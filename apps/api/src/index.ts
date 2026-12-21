import { app } from "./app";
import type { Env } from "./env";
import { runCron } from "./observability/cron";

export default {
  fetch: app.fetch,

  // Cron entry point. The job runner (CE-44) plugs in here and reports how many jobs it claimed.
  async scheduled(controller, _env, _ctx) {
    await runCron(controller.cron, async () => ({ jobsClaimed: 0 }));
  },
} satisfies ExportedHandler<Env>;
