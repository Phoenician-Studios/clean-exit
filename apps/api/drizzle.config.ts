import { defineConfig } from "drizzle-kit";

// Generates SQL migrations from the schema: pnpm --filter @clean-exit/api db:generate.
// Wrangler applies them to D1 (wrangler d1 migrations apply).
export default defineConfig({
  dialect: "sqlite",
  schema: "./src/db/schema/index.ts",
  out: "./migrations",
});
