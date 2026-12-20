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
