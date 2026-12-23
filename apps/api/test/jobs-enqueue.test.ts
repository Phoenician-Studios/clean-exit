import { beforeEach, describe, expect, it } from "vitest";
import { enqueueJob } from "../src/jobs/enqueue";
import { db, readJob, recordingJob } from "./job-helpers";
import { job } from "../src/db/schema";
import { clearData } from "./seed-helpers";

const RUN_AT = new Date("2026-12-24T09:00:00.000Z");

beforeEach(async () => {
  await clearData();
});

describe("enqueueJob", () => {
  it("queues a job with its kind, payload and run-at time", async () => {
    const { definition } = recordingJob("reminder");

    const added = await enqueueJob(
      db,
      definition,
      { id: "r1" },
      {
        runAt: RUN_AT,
        idempotencyKey: "reminder:r1",
      },
    );

    expect(added).toBe(true);
    const [row] = await db.select().from(job);
    expect(await readJob(row!.id)).toMatchObject({
      kind: "reminder",
      payload: { id: "r1" },
      runAt: "2026-12-24T09:00:00.000Z",
      status: "queued",
      attempts: 0,
    });
  });

  it("does nothing when the same idempotency key is enqueued again", async () => {
    const { definition } = recordingJob("reminder");
    const options = { runAt: RUN_AT, idempotencyKey: "reminder:r1" };

    await enqueueJob(db, definition, { id: "r1" }, options);
    const again = await enqueueJob(db, definition, { id: "r1" }, options);

    expect(again).toBe(false);
    expect(await db.select().from(job)).toHaveLength(1);
  });

  it("rejects a payload its parser refuses, and queues nothing", async () => {
    const { definition } = recordingJob("reminder");
    const bad = { id: 7 } as unknown as { id: string };

    await expect(
      enqueueJob(db, definition, bad, { runAt: RUN_AT, idempotencyKey: "reminder:bad" }),
    ).rejects.toThrow("Expected { id: string }");
    expect(await db.select().from(job)).toHaveLength(0);
  });
});
