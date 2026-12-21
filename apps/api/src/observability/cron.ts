import { describeError, log } from "./log";

/** What a cron run reports back for its log line. */
export interface CronRunResult {
  jobsClaimed: number;
}

/**
 * Runs one cron tick and writes one log line for it, with how many jobs it
 * claimed and how long it took. A failing run is logged and rethrown, so
 * Cloudflare still records the invocation as failed.
 */
export async function runCron(
  cron: string,
  run: () => Promise<CronRunResult>,
): Promise<CronRunResult> {
  const started = Date.now();
  try {
    const result = await run();
    log("info", {
      msg: "cron run",
      cron,
      status: "ok",
      jobsClaimed: result.jobsClaimed,
      durationMs: Date.now() - started,
    });
    return result;
  } catch (err) {
    log("error", {
      msg: "cron run",
      cron,
      status: "failed",
      durationMs: Date.now() - started,
      error: describeError(err),
    });
    throw err;
  }
}
