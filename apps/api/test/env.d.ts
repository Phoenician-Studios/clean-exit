// Tells the cloudflare:workers types what the Worker's main module and bindings are,
// so tests get typed access to exports.default and env.
type WorkerEnv = import("../src/env").Env;

declare namespace Cloudflare {
  interface GlobalProps {
    mainModule: typeof import("../src/index");
  }
  interface Env extends WorkerEnv {
    /** Set by vitest.config.ts for tests only. */
    TEST_MIGRATIONS: import("cloudflare:test").D1Migration[];
    TEST_SEEDS: string[];
  }
}
