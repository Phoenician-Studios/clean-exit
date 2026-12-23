import { app } from "./app";
import type { Env } from "./env";
import { jobRegistry } from "./jobs/kinds";
import { runDueJobs } from "./jobs/runner";
import { runCron } from "./observability/cron";

export default {
  fetch: app.fetch,

  // Every 5 minutes (wrangler.jsonc): run the background jobs that are due.
  async scheduled(controller, env, _ctx) {
    await runCron(controller.cron, () => runDueJobs(env, jobRegistry));
  },
} satisfies ExportedHandler<Env>;
