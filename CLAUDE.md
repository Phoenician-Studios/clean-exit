# Clean Exit

Helps US renters move out on time and get their full deposit back. TypeScript everywhere: a React web app, a Hono API on Cloudflare Workers, and a shared package of Zod schemas. See README.md for layout and commands.

## Tickets

Work is tracked in the Jira project **CE** on studioartemis.atlassian.net. Tickets are grouped into lanes (epics), and each lane is one person's line of work. A ticket only depends on earlier tickets in its own lane or on the Infrastructure lane.

Statuses: To Do > In Progress > In Code Review > Done.

- Assign the ticket to yourself and move it to In Progress before starting.
- Move it to In Code Review when the pull request is open, and to Done when it merges.
- Every acceptance criterion on the ticket is met, or the pull request says which one isn't and why.

## Branches, commits and pull requests

- Branch: `feat/CE-123-short-description` (use `fix/` for bug fixes).
- Pull request title: `CE-123: What changed`.
- The pull request description lists the ticket's acceptance criteria as a checklist and says how each was verified.
- `main` only changes through pull requests. Never push to it directly.
- No `Co-Authored-By` lines in commit messages.

## Words and decisions

- Use the terms in GLOSSARY.md in code, copy, tickets and pull requests: Renter, Move, Moving Day, Lease Answers, Provider and so on. Each entry lists words to avoid. In particular, never write Broker, User (for a renter) or Notification (for a Reminder).
- Decisions that shape the product are recorded in docs/adr. Any change that departs from a recorded decision, or makes a new one of the same weight, adds a new ADR in the same pull request. Never edit an accepted ADR to change its meaning; supersede it with a new one.

## Code

- Request and response shapes live in `packages/shared` as Zod schemas. The API and the web app both import them. Never redefine a shape locally.
- API routes live under `/api/v1`.
- Before opening a pull request, run `pnpm typecheck`, `pnpm lint` and `pnpm format:check`.
- Keep changes to what the ticket asks for. No speculative abstractions.

## Quality bar

Every change meets these, whatever the ticket. If a ticket can't, the pull request says which one and why.

**Layout**

- Group code by feature (`apps/web/src/lease-finder/`, `packages/shared/src/plan/`), not by kind of file.
- Keep logic out of React components and Hono handlers. Put rules, parsing and ranking in plain functions that can be tested without a browser or a Worker. Components and handlers wire those functions to the screen or the request.
- One module, one job. Split a file once it does two unrelated things.
- Screens are built from the shared components in `apps/web/src/ui/` and the token utilities (`bg-surface`, `text-ink`...). No raw colour classes or hex values in screens; add a token, and a contrast check for it, instead.

**Functionality**

- Every screen handles loading, empty and error states, and works at phone and desktop widths.
- Every interactive element works with a keyboard and a screen reader: real buttons and labels, visible focus, WCAG AA contrast.
- Validate input at the edge with the shared Zod schemas. Never trust data from the client.
- Async work that the Renter can start twice (file picks, form submits) ignores stale results.

**Testing**

- Every pure function has unit tests that cover its branches and edge cases, including "not stated" answers and past dates.
- Keep unit tests proportionate: cover the important cases and edge cases with small, representative samples, with no giant local datasets or long loops. Larger data in a test database is fine within the provider's free tier limits.
- A bug fix starts with a test that fails without the fix.
- API routes are tested in the Workers runtime through `exports.default.fetch`.
- Every screen has component tests (`*.test.tsx`, React Testing Library) for its loading, empty, error and success states, and each ends with an `axeViolations` check. See README.md, Tests.
- Never skip, disable or loosen a test to get CI green.

**Observability**

- The API logs one structured JSON line per request, with a request id, the route, the status and the duration. Background jobs log the same for each job they run.
- Errors are logged with enough context to reproduce them, and are reported to error tracking once CE-27 sets it up.
- Never log what a Renter wrote or uploaded: lease text, addresses, names, emails or photos. Log ids instead.

**Dependencies and security**

- Add a dependency only when it saves real work, and pin it through the lockfile.
- Secrets live in `.dev.vars` locally and in Cloudflare when deployed, never in the repo.
