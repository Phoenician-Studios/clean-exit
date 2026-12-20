// Tells the cloudflare:workers types what the Worker's main module and bindings are,
// so tests get typed access to exports.default and env.
type WorkerEnv = import("../src/env").Env;

declare namespace Cloudflare {
  interface GlobalProps {
    mainModule: typeof import("../src/index");
  }
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  interface Env extends WorkerEnv {}
}
