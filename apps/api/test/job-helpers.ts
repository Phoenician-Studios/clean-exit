import { env } from "cloudflare:workers";
import { eq } from "drizzle-orm";
import { database } from "../src/db/client";
import { job } from "../src/db/schema";
import { defineJob } from "../src/jobs/registry";

export const db = database(env.DB);

/** A payload parser that wants `{ id: string }`, the way a Zod schema would. */
export const parseId = {
  parse(input: unknown): { id: string } {
    if (typeof input === "object" && input && typeof (input as { id?: unknown }).id === "string") {
      return { id: (input as { id: string }).id };
    }
    throw new Error("Expected { id: string }");
  },
};

/** A job kind whose handler records each payload id it sees, or throws when told to. */
export function recordingJob(kind = "record", fail = false) {
  const seen: string[] = [];
  const definition = defineJob({
    kind,
    payload: parseId,
    async run({ id }) {
      seen.push(id);
      if (fail) throw new Error(`could not process ${id}`);
    },
  });
  return { definition, seen };
}

let counter = 0;

/** Puts a job straight into the table, bypassing enqueueJob, so tests can set any state. */
export async function insertJob(
  fields: Partial<typeof job.$inferInsert> & { runAt: string },
): Promise<string> {
  counter += 1;
  const id = fields.id ?? `job-${counter}`;
  await db.insert(job).values({
    kind: "record",
    payload: { id },
    idempotencyKey: `key-${id}`,
    ...fields,
    id,
  });
  return id;
}

export async function readJob(id: string) {
  const [row] = await db.select().from(job).where(eq(job.id, id));
  if (!row) throw new Error(`No job ${id}`);
  return row;
}

export const at = (iso: string) => new Date(iso);
