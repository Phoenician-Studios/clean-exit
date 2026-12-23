# Staging

A private copy of Clean Exit that updates itself on every merge to `main`. Only Clement can open it. The reasons for this setup are in [ADR 0009](adr/0009-staging-on-workers-builds.md).

| What           | Where                                                                |
| -------------- | -------------------------------------------------------------------- |
| Address        | The Worker's workers.dev address (added here once the Worker exists) |
| Worker         | `clean-exit-staging` in the Studio Artemis Cloudflare account        |
| Database       | D1 database `clean-exit-staging`, bound as `DB`                      |
| Cron           | Every 5 minutes, runs the background jobs and logs a `cron run` line |
| Access         | Cloudflare Access on the Worker's addresses, allowing Clement only   |
| Worker secrets | None yet. Each one gets a row here (name only, never the value)      |

## How a deploy works

Workers Builds watches `main`. On each push it installs the workspace, builds the web app and runs [`apps/api/scripts/deploy-staging.sh`](../apps/api/scripts/deploy-staging.sh), which:

1. applies any new D1 migrations, stopping the deploy if one fails;
2. reloads the State Facts and letter templates, which replace their own rows;
3. reloads the sample Renter, so test sign-in always has a current Move to look at, and anything changed while trying staging starts fresh;
4. deploys the Worker with the web app's build as its static assets, setting `BUILD_VERSION` to the commit.

`/api/v1/health` reports that commit as `version`. A deploy doesn't wait for CI, so check the commit's checks if staging looks wrong. CI runs the same build as a dry run (`pnpm --filter @clean-exit/api build:staging`), so a broken config usually fails there first.

## Workers Builds settings

Set these on the Worker under **Settings > Build**:

| Setting         | Value                                  |
| --------------- | -------------------------------------- |
| Repository      | `Phoenician-Studios/clean-exit`        |
| Branch          | `main`                                 |
| Root directory  | `apps/api`                             |
| Build command   | `pnpm --filter @clean-exit/web build`  |
| Deploy command  | `pnpm run deploy:staging`              |
| Preview builds  | Off. Previews would share the database |
| Build variables | None                                   |

Workers Builds keeps its own deploy credentials inside Cloudflare, so nothing about deploying is stored in this repo or in GitHub. The token it creates for itself can deploy Workers but can't touch D1, so the deploy script would stop at the first migration. Give that token D1 access once, in Cloudflare: **My Profile > API Tokens**, edit the token Workers Builds created (it's named after the Worker), and add **Account > D1 > Edit** for the Studio Artemis account. The token never leaves Cloudflare.

## Getting in

Open the address and sign in through Cloudflare Access. Once in, the app works as it does locally: use test sign-in to act as the sample Renter. Test sign-in only answers on local and staging (`ENVIRONMENT` in `wrangler.jsonc`), and Access is what keeps it private here.

## Setting it up from scratch

1. Create the D1 database `clean-exit-staging` in the dashboard and put its id in `env.staging` in `apps/api/wrangler.jsonc`.
2. Under Workers & Pages, import the repository and enter the settings above. Name the Worker `clean-exit-staging`.
3. Add **Account > D1 > Edit** to the build token Workers Builds created, as described above, then retry the first build.
4. Turn on Cloudflare Access for the Worker's workers.dev address (the Worker's **Settings > Domains & Routes**), allowing Clement only. This needs the account's free Zero Trust plan.
5. Open the address signed out and check you get the Access sign-in.
