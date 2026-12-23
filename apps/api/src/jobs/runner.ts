import { eq } from "drizzle-orm";
import type { BatchItem } from "drizzle-orm/batch";
import { database } from "../db/client";
import { job } from "../db/schema";
import type { Env } from "../env";
import type { CronRunResult } from "../observability/cron";
import { describeError, log } from "../observability/log";
import { claimDueJobs, type ClaimedJob } from "./claim";
import type { JobRegistry } from "./registry";
import { afterFailure, errorSummary } from "./retry";

/**
 * Jobs claimed per cron run. The Workers free plan allows 50 subrequests per invocation and
 * the runner itself uses two D1 calls, so each job can afford about one outside call.
 */
export const BATCH_SIZE = 50;

/** A failure that a retry can't fix, such as a payload that no longer parses. */
class PermanentJobError extends Error {
  override name = "PermanentJobError";
}

export interface RunOptions {
  /** Where the runner reads the time. Tests pass a fixed or stepping clock. */
  clock?: () => Date;
  batchSize?: number;
}

export type RunResult = { ok: true } | { ok: false; error: unknown; permanent: boolean };

/** Where a job ends up after a run, as the columns to write and the status to log. */
interface NextState {
  logStatus: "done" | "retrying" | "failed";
  columns: Partial<typeof job.$inferInsert>;
}

/**
 * Claims the jobs that are due and runs them one after another. Results are written back
 * in a single batch at the end, so a run costs two D1 calls however many jobs it claims.
 * If the Worker dies before that write, the claims expire and the jobs run again, which
 * is why handlers must be safe to repeat.
 */
export async function runDueJobs(
  env: Env,
  registry: JobRegistry,
  options: RunOptions = {},
): Promise<CronRunResult> {
  const db = database(env.DB);
  const clock = options.clock ?? (() => new Date());
  const claimed = await claimDueJobs(db, clock(), options.batchSize ?? BATCH_SIZE);

  const updates: BatchItem<"sqlite">[] = [];
  for (const claimedJob of claimed) {
    const started = Date.now();
    const result = await runOne(env, registry, claimedJob);
    // Read the clock after the run, so a retry waits its full delay from when the job failed.
    const next = nextState(result, claimedJob, clock());
    updates.push(db.update(job).set(next.columns).where(eq(job.id, claimedJob.id)));
    logRun(claimedJob, next, result, Date.now() - started);
  }

  const [first, ...rest] = updates;
  if (first) await db.batch([first, ...rest]);
  return { jobsClaimed: claimed.length };
}

async function runOne(env: Env, registry: JobRegistry, claimedJob: ClaimedJob): Promise<RunResult> {
  try {
    const definition = registry.get(claimedJob.kind);
    if (!definition) throw new PermanentJobError(`No handler for job kind "${claimedJob.kind}"`);
    let payload: unknown;
    try {
      payload = definition.payload.parse(claimedJob.payload);
    } catch (err) {
      throw new PermanentJobError(`Payload is invalid: ${errorSummary(err)}`);
    }
    await definition.run(payload, { env, jobId: claimedJob.id, attempt: claimedJob.attempts });
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err, permanent: err instanceof PermanentJobError };
  }
}

/** Done, queued again after a delay, or failed for good. Pure, given the run's result. */
export function nextState(result: RunResult, claimedJob: ClaimedJob, now: Date): NextState {
  if (result.ok) {
    return { logStatus: "done", columns: { status: "done", claimedAt: null, lastError: null } };
  }
  const lastError = errorSummary(result.error);
  const retry = afterFailure(claimedJob.attempts, now);
  if (result.permanent || retry.status === "failed") {
    return { logStatus: "failed", columns: { status: "failed", claimedAt: null, lastError } };
  }
  return {
    logStatus: "retrying",
    columns: { status: "queued", runAt: retry.runAt.toISOString(), claimedAt: null, lastError },
  };
}

function logRun(claimedJob: ClaimedJob, next: NextState, result: RunResult, durationMs: number) {
  const fields = {
    msg: "job run",
    jobId: claimedJob.id,
    kind: claimedJob.kind,
    attempt: claimedJob.attempts,
    status: next.logStatus,
    durationMs,
  };
  if (result.ok) {
    log("info", fields);
    return;
  }
  const level = next.logStatus === "failed" ? "error" : "warn";
  log(level, { ...fields, error: describeError(result.error) });
}
