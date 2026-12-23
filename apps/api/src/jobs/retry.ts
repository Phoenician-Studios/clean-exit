/** A job that has failed this many times is given up on. */
export const MAX_ATTEMPTS = 5;

/**
 * A job claimed longer ago than this is assumed lost, because a cron run can't last longer
 * than 15 minutes. It is claimed again on the next run.
 */
export const CLAIM_TIMEOUT_MS = 20 * 60_000;

const FIRST_RETRY_DELAY_MS = 5 * 60_000;

export type AfterFailure = { status: "failed" } | { status: "queued"; runAt: Date };

/**
 * What happens to a job whose run number `attempt` just failed: tried again later, waiting
 * 5, 15, 45 and then 135 minutes, or given up on after the fifth failure.
 */
export function afterFailure(attempt: number, now: Date): AfterFailure {
  if (attempt >= MAX_ATTEMPTS) return { status: "failed" };
  const delay = FIRST_RETRY_DELAY_MS * 3 ** Math.max(0, attempt - 1);
  return { status: "queued", runAt: new Date(now.getTime() + delay) };
}

/** Claims made before this instant are treated as lost. */
export function claimExpiry(now: Date): Date {
  return new Date(now.getTime() - CLAIM_TIMEOUT_MS);
}

const MAX_ERROR_LENGTH = 1000;

/** The error text saved on a job: its name and message, cut to a sensible length. */
export function errorSummary(err: unknown): string {
  const text = err instanceof Error ? `${err.name}: ${err.message}` : String(err);
  return text.length > MAX_ERROR_LENGTH ? `${text.slice(0, MAX_ERROR_LENGTH - 1)}…` : text;
}
