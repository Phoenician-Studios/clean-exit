# Staging deploys through Workers Builds, as one Worker serving the web app and the API

Status: accepted on 2026-12-23. Clement chose a private staging site on that day, after the recommendation below. It changes how CE-12 planned to deploy, and replaces the separate Pages project that ADR 0002 lists among the services.

## Decision

Staging is one Worker, `clean-exit-staging`, in the Studio Artemis Cloudflare account. It serves the built web app as static assets and the API under `/api/v1`, from the same address. Cloudflare's own Git integration, Workers Builds, deploys it on every merge to `main`: it builds the web app, then runs `pnpm run deploy:staging` in `apps/api`, which applies the D1 migrations and seeds before deploying the Worker. Cloudflare Access sits in front of the whole address, so only Clement can open it.

## Why

**No deploy key in a public repo.** CE-12 planned to deploy from GitHub Actions with a Cloudflare API token kept as a GitHub secret. The repo is public (ADR 0008), and a token that can deploy to the studio account is the most damaging thing that could leak from it. Workers Builds holds its own credentials inside Cloudflare, so the repo and its CI never see one. Debuggery already deploys this way, and it has worked since 2026-12-22.

**One address for the web app and the API.** The web app already calls the API at `/api/...` on its own origin, through Vite's proxy in development. Serving both from one Worker keeps that true when deployed: no cross-origin requests, no CORS rules, and the session cookie stays first-party. One address also means one Access application to keep in step. Cloudflare now recommends Workers with static assets for new sites over Pages.

**Migrations run before the code that needs them.** The deploy script applies migrations first and stops on any failure, so a broken migration leaves the previous version serving.

## What it costs

- A deploy doesn't wait for CI. A change that passes review but fails CI on `main` still reaches staging. That's acceptable for staging. Production will need a gate, which is a decision for its own ticket.
- Build logs live in the Cloudflare dashboard, not in GitHub. Each build still reports a check run on its commit.
- Builds use the free plan's build minutes. At a few merges a day that's far below the limit.
- Pull requests don't get their own preview sites. Previews would share the staging database, so a branch's migration could break staging for everyone. Leave preview builds off.

## Alternatives considered

- **GitHub Actions with an API token** (CE-12's original plan): runs after CI passes, keeps logs in GitHub, but puts a deploy-capable secret on a public repo.
- **A Pages project for the web app plus a separate API Worker**: two deploys to keep in step, two addresses under Access, and cross-origin calls or a route rule to join them.
