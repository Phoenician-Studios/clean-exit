#!/bin/sh
# Deploys staging. Workers Builds runs this from apps/api after building the web app, on
# every merge to main (docs/staging.md). Any failed step stops the deploy, so a migration
# that fails leaves the previous version running.
set -eu

# Schema first, so new code never runs against an old schema.
wrangler d1 migrations apply DB --remote --env staging

# Reference data every environment needs. Both files replace their own rows, so running them
# on every deploy is safe and keeps them in step with the code.
wrangler d1 execute DB --remote --env staging --yes --file ../../packages/shared/seeds/state-facts.sql
wrangler d1 execute DB --remote --env staging --yes --file ../../packages/shared/seeds/letter-templates.sql

# The sample Renter that test sign-in uses. The file deletes and reloads it, so its dates
# stay relative to today and anything changed while trying staging starts fresh.
wrangler d1 execute DB --remote --env staging --yes --file seeds/dev-renter.sql

wrangler deploy --env staging --var "BUILD_VERSION:${WORKERS_CI_COMMIT_SHA:-unknown}"
