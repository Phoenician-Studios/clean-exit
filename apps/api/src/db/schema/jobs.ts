import { check, index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { nonNegative, oneOf, setOnInsert } from "../columns";

export const JOB_STATUSES = ["queued", "running", "done", "failed"] as const;

/** The background job queue. src/jobs claims and runs these from the cron trigger. */
export const job = sqliteTable(
  "job",
  {
    id: text("id").primaryKey(),
    kind: text("kind").notNull(),
    payload: text("payload", { mode: "json" }).notNull(),
    /** ISO 8601 instant in UTC. */
    runAt: text("run_at").notNull(),
    status: text("status", { enum: JOB_STATUSES }).notNull().default("queued"),
    attempts: integer("attempts").notNull().default(0),
    claimedAt: text("claimed_at"),
    lastError: text("last_error"),
    /** Makes enqueueing the same work twice a no-op. */
    idempotencyKey: text("idempotency_key").notNull().unique(),
    createdAt: setOnInsert(),
  },
  (t) => [
    check("job_status_check", oneOf(t.status, JOB_STATUSES)),
    check("job_attempts_check", nonNegative(t.attempts)),
    index("job_due_idx").on(t.status, t.runAt),
  ],
);
