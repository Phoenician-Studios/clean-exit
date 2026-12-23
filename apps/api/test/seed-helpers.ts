import { env } from "cloudflare:workers";

/**
 * Loads the seed files the way pnpm db:reset does. D1's exec() wants one statement per
 * line, so each file is split on the semicolons that end its statements.
 */
export async function loadSeeds(): Promise<void> {
  for (const file of env.TEST_SEEDS) {
    const statements = file
      .split(/;\s*$/m)
      .map((s) => s.replace(/^\s*--.*$/gm, "").trim())
      .filter(Boolean);
    await env.DB.batch(statements.map((s) => env.DB.prepare(s)));
  }
}

/**
 * Empties the database between tests. Test files share one D1, so each test starts from
 * here. Deleting Renters cascades to everything they own.
 */
export async function clearData(): Promise<void> {
  await env.DB.batch(
    ["renter", "verification", "state_fact", "letter_template", "job"].map((t) =>
      env.DB.prepare(`DELETE FROM ${t}`),
    ),
  );
}
