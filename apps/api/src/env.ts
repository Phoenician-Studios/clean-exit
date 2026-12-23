/** Where the Worker is running. Test-only features check this. */
export type Environment = "local" | "staging" | "production";

/** Bindings and variables available to the Worker. Keep in step with wrangler.jsonc. */
export interface Env {
  BUILD_VERSION: string;
  ENVIRONMENT: Environment;
  DB: D1Database;
}
