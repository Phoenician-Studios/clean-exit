import type { Database } from "../db/client";
import { job } from "../db/schema";
import type { JobDefinition } from "./registry";

export interface EnqueueOptions {
  runAt: Date;
  /**
   * Names the piece of work, such as `reminder:<id>`. Enqueueing the same key again does
   * nothing, so a caller can safely retry.
   */
  idempotencyKey: string;
}

/**
 * Adds a job to the queue. The payload is checked with the job's own parser first, so a bad
 * payload fails here rather than hours later in the cron run. Resolves to false when a job
 * with the same idempotency key already exists.
 */
export async function enqueueJob<Payload>(
  db: Database,
  definition: JobDefinition<Payload>,
  payload: Payload,
  options: EnqueueOptions,
): Promise<boolean> {
  const checked = definition.payload.parse(payload);
  const inserted = await db
    .insert(job)
    .values({
      id: crypto.randomUUID(),
      kind: definition.kind,
      payload: checked,
      runAt: options.runAt.toISOString(),
      idempotencyKey: options.idempotencyKey,
    })
    .onConflictDoNothing({ target: job.idempotencyKey })
    .returning({ id: job.id });
  return inserted.length > 0;
}
