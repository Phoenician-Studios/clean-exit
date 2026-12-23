import { and, asc, eq, gte, inArray, lt, lte, or, sql } from "drizzle-orm";
import type { Database } from "../db/client";
import { job } from "../db/schema";
import { claimExpiry, MAX_ATTEMPTS } from "./retry";

export type ClaimedJob = typeof job.$inferSelect;

/**
 * Claims up to `limit` jobs that are due, oldest first, in one statement. D1 runs statements
 * one at a time, so two overlapping runs can never claim the same job: the first run's UPDATE
 * moves it out of the queue before the second run's starts.
 *
 * Due means queued with a run-at time that has passed, however long ago, so a missed cron run
 * is caught up on the next one. A job whose claim has expired is due again, unless it has
 * used all its attempts, in which case it is marked failed in the same batch.
 */
export async function claimDueJobs(db: Database, now: Date, limit: number): Promise<ClaimedJob[]> {
  const nowIso = now.toISOString();
  const expiredBefore = claimExpiry(now).toISOString();
  const claimExpired = and(eq(job.status, "running"), lt(job.claimedAt, expiredBefore));

  const giveUpOnLost = db
    .update(job)
    .set({ status: "failed", lastError: "Stopped without finishing on its last attempt" })
    .where(and(claimExpired, gte(job.attempts, MAX_ATTEMPTS)));

  const due = db
    .select({ id: job.id })
    .from(job)
    .where(
      or(
        and(eq(job.status, "queued"), lte(job.runAt, nowIso)),
        and(claimExpired, lt(job.attempts, MAX_ATTEMPTS)),
      ),
    )
    .orderBy(asc(job.runAt))
    .limit(limit);

  const claim = db
    .update(job)
    .set({ status: "running", claimedAt: nowIso, attempts: sql`${job.attempts} + 1` })
    .where(inArray(job.id, due))
    .returning();

  const [, claimed] = await db.batch([giveUpOnLost, claim]);
  // RETURNING doesn't promise any order, so restore oldest first.
  return claimed.sort((a, b) => a.runAt.localeCompare(b.runAt));
}
