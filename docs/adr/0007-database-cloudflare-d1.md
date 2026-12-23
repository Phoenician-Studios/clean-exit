# The database is Cloudflare D1, not Neon Postgres

Status: proposed. Waiting for Clement's sign-off. Until then, the design doc's Neon assumption stands.

The design assumed Neon Postgres, with a leaning to keep it unless Neon's wake-up delay made the first screen slow. Checking the free plans showed a bigger problem: the reminder cron and Neon's free compute allowance don't fit together. D1 has no wake-up, needs no new account, and fits the data model, so this record picks D1.

## What was found (2026-12-23)

**Neon's free plan doesn't survive the cron.** The free compute sleeps after 5 minutes idle, and this can't be turned off. The plan gives 100 compute-unit hours per project per month. The Worker's cron runs every 5 minutes (CE-44) and reads the jobs table on every run, so the compute never gets to sleep. The smallest compute (0.25 CU) running all month uses about 183 CU-hours (0.25 × 730 hours). That's well past 100, and Neon suspends the project for the rest of the month when it runs out, so reminders and sign-in would stop in week three. Running the cron less often makes reminders late, and keeping it every 5 minutes means Neon's paid plan from the first day.

**The wake-up delay.** Neon says a cold start "typically takes a few hundred milliseconds", before network time. With the cron keeping the compute awake, a Renter would rarely see it, but that only matters if the hours problem above is solved. I didn't time it: that needs a Neon account and a deployed Worker, and the hours limit decides the question either way.

**D1's free plan is big enough at launch.**

| Free plan limit (Workers Free) | D1                               | What Clean Exit needs at launch                                               |
| ------------------------------ | -------------------------------- | ----------------------------------------------------------------------------- |
| Storage                        | 500 MB per database, 5 GB in all | Text rows only. Photos live in R2 (ADR 0003), so a Move is a few kilobytes    |
| Rows read                      | 5 million a day                  | A cron run reads a handful of due jobs. A Renter's screen reads tens of rows  |
| Rows written                   | 100,000 a day                    | A few dozen writes per active Renter a day                                    |
| Queries per Worker run         | 50                               | The cron must claim and finish jobs in batched statements, not one query each |
| Wake-up                        | None. It's part of the Worker    | First screen is as fast as any other request                                  |
| Backups                        | Time Travel, 7 days              | Restore to any minute in the last week                                        |

When a daily limit runs out, queries fail until 00:00 UTC. That's the main risk; the error tracking ticket (CE-27) should alert on it, and the Workers Paid plan ($5 a month) lifts the limits within minutes.

**The data model fits SQLite.** Nothing in the design needs Postgres-only features:

- Dates are stored as ISO 8601 text (`2027-06-28`, or a full UTC timestamp), which sorts correctly. The shared Zod schemas already pass dates as these strings.
- Enums (task origin, status, job state) become text columns with CHECK constraints, generated from the shared schemas.
- JSON payloads (job payloads, lease answers of the checklist type) are text with SQLite's JSON functions.
- The job queue claims work with one statement, because D1 runs writes one at a time: `UPDATE job SET status = 'running', claimed_at = ?, attempts = attempts + 1 WHERE id IN (SELECT id FROM job WHERE status = 'queued' AND run_at <= ? ORDER BY run_at LIMIT ?) RETURNING *`. Two overlapping cron runs can't take the same job, which is what Postgres needed `FOR UPDATE SKIP LOCKED` for.
- Drizzle and Better Auth both support D1, so CE-13 and CE-32 keep the libraries they planned to use.

## Decision

Use one D1 database per environment (local, staging, production), in the Studio Artemis Cloudflare account (ADR 0002), through Drizzle. Local development and tests use Miniflare's D1, so CE-13 (migrations, seeded Renter, test sign-in) can be built and tested before staging exists.

## Consequences

- No new vendor or account. Staging (CE-12) still needs the Cloudflare API token as a GitHub secret.
- Once this is accepted, CE-13 and CE-44 change from Postgres to D1, and the design doc's data model section moves from Postgres types to the SQLite types above.
- Moving to Postgres later means a data export and a new set of migrations. Drizzle keeps the queries close, so it's days of work, not a rewrite.
- Daily free limits can stop the app until midnight UTC. Watch usage from launch and move to Workers Paid before it gets close.

## Considered Options

- **Neon Postgres on the free plan.** Rejected: a 5-minute cron uses about 183 of the 100 free compute hours a month.
- **Neon Postgres on a paid plan.** Works, with full Postgres. Rejected for launch: a monthly bill from day one and a second vendor, for features the data model doesn't need.
- **Neon with an hourly cron.** Lets the compute sleep, but a reminder can be up to an hour late and the first screen after idle waits for the wake-up.

Sources: [D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/), [D1 limits](https://developers.cloudflare.com/d1/platform/limits/), [Neon plans](https://neon.com/docs/introduction/plans), [Neon connection latency](https://neon.com/docs/connect/connection-latency). Checked 2026-12-23.
