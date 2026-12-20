import { app } from "./app";
import type { Env } from "./env";

export default {
  fetch: app.fetch,

  // Cron entry point. The job runner (CE-44) plugs in here.
  async scheduled(_controller, _env, _ctx) {},
} satisfies ExportedHandler<Env>;
