import path from "node:path";
import { readFileSync } from "node:fs";
import { defineConfig } from "vitest/config";
import { cloudflareTest, readD1Migrations } from "@cloudflare/vitest-plugin";

// Runs API tests inside the Workers runtime (workerd), using the same wrangler config as dev.
// Each test file gets a fresh D1 with the migrations applied (test/apply-migrations.ts).
// The seeds are passed in as text, so tests load exactly what pnpm db:reset loads.
export default defineConfig(async () => {
  const migrations = await readD1Migrations(path.join(__dirname, "migrations"));
  const seed = (file: string) => readFileSync(path.join(__dirname, file), "utf8");
  return {
    plugins: [
      cloudflareTest({
        wrangler: { configPath: "./wrangler.jsonc" },
        miniflare: {
          bindings: {
            TEST_MIGRATIONS: migrations,
            TEST_SEEDS: [
              seed("../../packages/shared/seeds/state-facts.sql"),
              seed("../../packages/shared/seeds/letter-templates.sql"),
              seed("seeds/dev-renter.sql"),
            ],
          },
        },
      }),
    ],
    test: { setupFiles: ["./test/apply-migrations.ts"] },
  };
});
