# Clean Exit

Helps US renters move out on time and get their full deposit back.

Status: early development, not live yet. The code is public to read. There is no open-source licence, so all rights are reserved (see [ADR 0008](docs/adr/0008-public-repo-real-product.md)).

## What's in the repo

One pnpm workspace, all TypeScript:

| Path              | What it is                                                                                          |
| ----------------- | --------------------------------------------------------------------------------------------------- |
| `apps/web`        | React 19 web app (Vite, React Router, TanStack Query, Tailwind). The API Worker serves its build.   |
| `apps/api`        | Hono API on a Cloudflare Worker. Serves `/api/v1/*` and runs background jobs from its cron trigger. |
| `packages/shared` | Zod schemas and types shared by the web app and the API.                                            |

The API and the web app import request and response shapes from `@clean-exit/shared`, so a change to a shape fails the type check on both sides until they agree.

### State Facts

The renter law the app relies on lives in `packages/shared/src/state-law`, one typed entry per fact with its statute link, effective date, version and the date it was last checked against the official text. Change a fact there and bump its version. `seed.test.ts` keeps `packages/shared/seeds/state-facts.sql` in step with the data: after a change, rebuild it with `pnpm --filter @clean-exit/shared exec vitest run -u src/state-law` and commit both. CI fails if they drift apart.

## Setup

Requirements: Node 22 (see `.nvmrc`) and pnpm 10 (`corepack enable` picks up the pinned version).

```sh
pnpm install
pnpm dev
```

`pnpm dev` starts both apps:

- Web app: http://localhost:5173
- API: http://localhost:8787 (the web app proxies `/api` to it)

Check the API with `curl localhost:8787/api/v1/health`.

## Database

The API stores everything in Cloudflare D1 (ADR 0007). The schema is Drizzle code in `apps/api/src/db/schema`, one file per area, and its SQL migrations are in `apps/api/migrations`. Locally and in tests, D1 runs inside Miniflare, so no Cloudflare account is needed.

- `pnpm db:reset` gives you a fresh local database with every migration applied, the Texas State Facts, and the seeded Renter (`apps/api/seeds/dev-renter.sql`): a Texas Move 45 days out with Lease Answers, eleven Tasks in every status (one of them overdue), a due Reminder and an earlier closed Move with a Deposit case.
- `POST /api/v1/test/sign-in` signs you in as that Renter and sets a `ce_session` cookie. It works on local and staging only; anywhere else it answers 404.
- After changing the schema, run `pnpm --filter @clean-exit/api db:generate` and commit the new migration with it. Never edit a migration that has been merged.

Times are stored as ISO 8601 text in UTC and calendar dates as `YYYY-MM-DD`. Money is integer cents. Enums are checked by the database with the same values as the shared Zod schemas. The four Better Auth tables (`renter`, `session`, `account`, `verification`) keep the column types its Drizzle adapter expects, which means epoch-millisecond timestamps.

## Today screen

`/` is the Today screen: the countdown to Moving Day in the colour of the current Phase, overdue Tasks, and the next three Tasks to check off. It reads the same cached Plan as `/plan`, so a Task checked off here is done there too. Once a Move is past Moving Day it shows where the Deposit stands instead, from `GET /api/v1/moves/:id/deposit`. A Renter with more than one Move can switch with `?move=<id>`; the seed's closed Move shows a Deposit received in part.

## Plan screen

`/plan` shows the signed-in Renter's current Move: overdue Tasks first, then every Task by week, with a filter by where each came from. A Renter can check a Task off, skip it with an optional reason, snooze it to a date they pick, or open its how-to. Changes show at once and save straight away through `PATCH /api/v1/tasks/:id`; if a save fails the Task goes back to how it was and the screen says so.

Real sign-in comes with CE-32. Until then the screen offers "Sign in as the test Renter" in local development, after `pnpm db:reset`.

`/plan/add` adds a Task. The Renter can write their own (a title, a date and optional notes) or pick from the library of Tasks that only some moves need, each dated for their Move with a suggestion they can change. `GET /api/v1/moves/:id/library` lists the library and marks what's already in the Plan, and `POST /api/v1/moves/:id/tasks` adds one; a Library Task can only be in a Plan once, which a unique index enforces. Back on the Plan, the Renter can edit the Tasks they wrote (`PATCH` with `action: "edit"`) and delete any Task they added (`DELETE /api/v1/tasks/:id`). Core Tasks and Tasks from the lease rules can be skipped but not deleted.

## Lease Questions

`/lease` asks the six Lease Questions from `packages/shared/src/lease/questions.ts`. On a phone it shows one at a time and saves each answer on Next; on a desktop it shows all six and saves them together. Every question has "My lease doesn't say", saved as not stated rather than left blank, and a question left blank simply stays unanswered. The screen checks answers with the same shared `LeaseAnswer` schema the API uses.

`PUT /api/v1/moves/:id/lease` saves only the answers that changed and records which questions changed in the `lease_terms_change` table, so the Plan can update to match (CE-42).

## Letters

`/letters` lists the three letters a Renter can send: their Notice, a request to stop a utility, and their forwarding address for the landlord. `/letters/:kind` fills one in from the Move (name, addresses, dates) and leaves anything we don't know, such as the landlord's name, as a [bracketed prompt]. The Renter can edit any of it, then copy it, download it as a PDF on US Letter paper, or open it in their mail app. Marking it as sent saves the text and date to the Move and checks off the letter's Task.

The wording lives in `packages/shared/src/letters/templates.ts` and is loaded into the `letter_template` table from `packages/shared/seeds/letter-templates.sql`, the same way as State Facts. To change a letter, edit it, bump its version and rebuild the seed with `pnpm --filter @clean-exit/shared exec vitest run -u src/letters`. The API always serves the highest version, and each sent letter records the version it started from.

## End-to-end tests

`pnpm --filter @clean-exit/web e2e` resets the local database, starts `pnpm dev` and runs the Playwright tests in `apps/web/e2e` at a phone and a desktop size. They also run axe in the browser, where colour contrast can be measured. CE-26 will run them in CI.

## Background jobs

Work that has to happen later, such as sending a Reminder, goes in the `job` table. The Worker's cron trigger runs every 5 minutes, claims up to 50 jobs that are due (including any a missed run left behind), runs them and writes back the results. A job that throws is tried again after 5, 15, 45 and 135 minutes, and is marked failed with its last error after the fifth attempt. Each job logs one line with its id, kind, attempt, status and duration.

- To add a kind of job, write it with `defineJob` (a kind, a payload parser such as a shared Zod schema, and a `run` function) next to the feature it belongs to, and list it in `apps/api/src/jobs/kinds.ts`.
- Queue one with `enqueueJob`, giving a run-at time and an idempotency key that names the work, such as `reminder:<id>`. Queueing the same key twice does nothing.
- Jobs run at least once, so `run` must be safe to repeat. Throw errors that name ids, never what a Renter wrote.
- With `pnpm dev` running, `curl http://localhost:8787/__scheduled` triggers a cron run by hand.

## Commands

| Command          | What it does                                              |
| ---------------- | --------------------------------------------------------- |
| `pnpm dev`       | Runs the web app and the API together                     |
| `pnpm db:reset`  | Rebuilds the local database with the seeded Renter        |
| `pnpm typecheck` | Type checks every package                                 |
| `pnpm lint`      | Lints the whole repo                                      |
| `pnpm test`      | Runs all tests (API tests run inside the Workers runtime) |
| `pnpm format`    | Formats with Prettier                                     |
| `pnpm build`     | Builds the web app and dry-runs the Worker bundle         |

## Design system

Colours, type, spacing and radius are design tokens. Colour values live in `apps/web/src/ui/tokens.ts`, and a unit test checks every text and control pairing against WCAG AA in the light and dark themes. Besides the teal accent for actions there are four spot colours (sky, violet, sun, coral). `apps/web/src/ui/tone.ts` gives each one a solid look (a fill with `on-<tone>` text) and a soft look (a tint with ink text); each Phase of a Move has its own tone, and cards and empty states show their icon on a tile of colour. Shared components (button, text field, checkbox, task row, card, banner, dialog, empty state, toast) are in `apps/web/src/ui/`. Run `pnpm dev` and open http://localhost:5173/design to see them all at phone and desktop widths in either theme.

The core screens (Onboarding, Lease questions, Today, Plan, Deposit) are sketched at http://localhost:5173/sketches, built from those components with sample data. Pick a screen and a state (with data, empty, loading, offline, error) to see its phone and desktop layouts side by side. The sketches live in `apps/web/src/sketches/` and are the starting point for each feature's real screen.

## Tests

- **Unit tests** (`*.test.ts`) cover plain functions. In the web app they run in Node.
- **Component tests** (`apps/web/src/**/*.test.tsx`) render React screens in jsdom with React Testing Library. Find elements the way a Renter would, by role, label or text, and finish with `axeViolations(container)` from `apps/web/src/test/axe.ts` to catch accessibility problems. Colour contrast can't be measured in jsdom, so the end-to-end tests check it.
- **API tests** (`apps/api/test`) run inside the Workers runtime and call the Worker through `exports.default.fetch`.

Run one kind in the web app with `pnpm --filter @clean-exit/web exec vitest run --project component` (or `--project unit`).

## Logs

The API writes one JSON line per request (request id, method, route pattern, status, duration) and one per cron run. Every response carries an `x-request-id` header that matches its log line, and error responses include it in the body. Use the helpers in `apps/api/src/observability/` for any new logging, and never log what a Renter wrote or uploaded.

## Docs

- [System design doc](https://claude.ai/artifact/TDKBX4vL8aZJW9RXKWHBPx): requirements, architecture, data model, API and failure modes (private claude.ai doc)
- [Confluence space CE](https://studioartemis.atlassian.net/wiki/spaces/CE): overview, decision records and glossary
- [GLOSSARY.md](GLOSSARY.md): the words we use for the product, in code and in conversation
- [docs/adr](docs/adr): architecture decision records
- [docs/staging.md](docs/staging.md): the private staging site, how it deploys and how to get in

## Working on it

Work is tracked in the Jira project CE. See [CLAUDE.md](CLAUDE.md) for branch, pull request and ticket conventions. They apply to people and coding agents alike.
