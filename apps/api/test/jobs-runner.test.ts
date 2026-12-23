import { env } from "cloudflare:workers";
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from "vitest";
import { createRegistry, defineJob } from "../src/jobs/registry";
import { BATCH_SIZE, runDueJobs } from "../src/jobs/runner";
import { at, insertJob, parseId, readJob, recordingJob } from "./job-helpers";
import { clearData } from "./seed-helpers";

const NOW = "2026-12-23T12:00:00.000Z";
const minutesFromNow = (m: number) => new Date(Date.parse(NOW) + m * 60_000).toISOString();

let logSpy: MockInstance<typeof console.log>;
let warnSpy: MockInstance<typeof console.warn>;

beforeEach(async () => {
  await clearData();
  logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
  warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("runDueJobs", () => {
  it("runs a due job and marks it done", async () => {
    const { definition, seen } = recordingJob();
    const id = await insertJob({ runAt: minutesFromNow(-1) });

    const result = await runDueJobs(env, createRegistry([definition]), { clock: () => at(NOW) });

    expect(result).toEqual({ jobsClaimed: 1 });
    expect(seen).toEqual([id]);
    expect(await readJob(id)).toMatchObject({ status: "done", attempts: 1, lastError: null });
  });

  it("leaves jobs that aren't due yet", async () => {
    const { definition, seen } = recordingJob();
    const id = await insertJob({ runAt: minutesFromNow(10) });

    await runDueJobs(env, createRegistry([definition]), { clock: () => at(NOW) });

    expect(seen).toEqual([]);
    expect(await readJob(id)).toMatchObject({ status: "queued", attempts: 0 });
  });

  it("catches up on jobs a skipped cron run should have taken", async () => {
    const { definition, seen } = recordingJob();
    const late = await insertJob({ runAt: minutesFromNow(-12) });
    const veryLate = await insertJob({ runAt: minutesFromNow(-180) });

    await runDueJobs(env, createRegistry([definition]), { clock: () => at(NOW) });

    expect(seen).toEqual([veryLate, late]);
  });

  it("never gives the same job to two overlapping runs", async () => {
    const { definition, seen } = recordingJob();
    for (let i = 0; i < 10; i += 1) await insertJob({ runAt: minutesFromNow(-1) });
    const registry = createRegistry([definition]);

    const [first, second] = await Promise.all([
      runDueJobs(env, registry, { clock: () => at(NOW), batchSize: 6 }),
      runDueJobs(env, registry, { clock: () => at(NOW), batchSize: 6 }),
    ]);

    expect(first.jobsClaimed + second.jobsClaimed).toBe(10);
    expect(new Set(seen).size).toBe(10);
    expect(seen).toHaveLength(10);
  });

  it("retries a failing job with backoff and fails it after 5 attempts with its error", async () => {
    const { definition } = recordingJob("record", true);
    const registry = createRegistry([definition]);
    const id = await insertJob({ runAt: minutesFromNow(-1) });
    const runAts: string[] = [];

    let now = at(NOW);
    for (let attempt = 1; attempt <= 5; attempt += 1) {
      const runStart = now;
      const { jobsClaimed } = await runDueJobs(env, registry, { clock: () => runStart });
      expect(jobsClaimed).toBe(1);
      const row = await readJob(id);
      runAts.push(row.runAt);
      now = new Date(Date.parse(row.runAt) + 1000);
    }

    const row = await readJob(id);
    expect(row).toMatchObject({
      status: "failed",
      attempts: 5,
      claimedAt: null,
      lastError: `Error: could not process ${id}`,
    });
    const gaps = runAts.slice(0, 4).map((runAt, i) => {
      const previousRun = i === 0 ? Date.parse(NOW) : Date.parse(runAts[i - 1]!) + 1000;
      return (Date.parse(runAt) - previousRun) / 60_000;
    });
    expect(gaps).toEqual([5, 15, 45, 135]);
    expect(
      (await runDueJobs(env, registry, { clock: () => at("2027-01-01T00:00:00.000Z") }))
        .jobsClaimed,
    ).toBe(0);
  });

  it("counts a retry's delay from when the job failed, not from when the run started", async () => {
    // The run starts at NOW; the slow job ahead takes 9 minutes before the next one fails.
    let current = at(NOW);
    const slow = defineJob({
      kind: "slow",
      payload: parseId,
      async run() {
        current = new Date(Date.parse(NOW) + 9 * 60_000);
      },
    });
    const { definition: failing } = recordingJob("flaky", true);
    await insertJob({ kind: "slow", runAt: minutesFromNow(-2) });
    const id = await insertJob({ kind: "flaky", runAt: minutesFromNow(-1) });

    await runDueJobs(env, createRegistry([slow, failing]), { clock: () => current });

    expect((await readJob(id)).runAt).toBe(minutesFromNow(9 + 5));
  });

  it("fails a job straight away when no handler knows its kind", async () => {
    const id = await insertJob({ kind: "retired-kind", runAt: minutesFromNow(-1) });

    await runDueJobs(env, createRegistry([]), { clock: () => at(NOW) });

    expect(await readJob(id)).toMatchObject({
      status: "failed",
      attempts: 1,
      lastError: 'PermanentJobError: No handler for job kind "retired-kind"',
    });
  });

  it("fails a job straight away when its payload doesn't parse", async () => {
    const { definition, seen } = recordingJob();
    const id = await insertJob({ runAt: minutesFromNow(-1), payload: { id: 42 } });

    await runDueJobs(env, createRegistry([definition]), { clock: () => at(NOW) });

    expect(seen).toEqual([]);
    expect(await readJob(id)).toMatchObject({ status: "failed", attempts: 1 });
    expect((await readJob(id)).lastError).toContain("Payload is invalid");
  });

  it("claims again a job whose run was lost, and gives up on one with no attempts left", async () => {
    const { definition, seen } = recordingJob();
    const lostEarly = await insertJob({
      runAt: minutesFromNow(-60),
      status: "running",
      attempts: 2,
      claimedAt: minutesFromNow(-30),
    });
    const lostLast = await insertJob({
      runAt: minutesFromNow(-60),
      status: "running",
      attempts: 5,
      claimedAt: minutesFromNow(-30),
    });
    const stillRunning = await insertJob({
      runAt: minutesFromNow(-10),
      status: "running",
      attempts: 1,
      claimedAt: minutesFromNow(-5),
    });

    await runDueJobs(env, createRegistry([definition]), { clock: () => at(NOW) });

    expect(seen).toEqual([lostEarly]);
    expect(await readJob(lostEarly)).toMatchObject({ status: "done", attempts: 3 });
    expect(await readJob(lostLast)).toMatchObject({ status: "failed", attempts: 5 });
    expect(await readJob(stillRunning)).toMatchObject({ status: "running", attempts: 1 });
  });

  it("takes at most one batch per run, oldest first", async () => {
    const { definition, seen } = recordingJob();
    const oldest = await insertJob({ runAt: minutesFromNow(-30) });
    await insertJob({ runAt: minutesFromNow(-20) });
    const newest = await insertJob({ runAt: minutesFromNow(-10) });

    const { jobsClaimed } = await runDueJobs(env, createRegistry([definition]), {
      clock: () => at(NOW),
      batchSize: 2,
    });

    expect(jobsClaimed).toBe(2);
    expect(seen[0]).toBe(oldest);
    expect(await readJob(newest)).toMatchObject({ status: "queued" });
  });

  it("runs a full batch of 50 with two D1 calls", async () => {
    const { definition, seen } = recordingJob();
    for (let i = 0; i < BATCH_SIZE; i += 1) await insertJob({ runAt: minutesFromNow(-1) });
    const batchSpy = vi.spyOn(env.DB, "batch");
    const prepareSpy = vi.spyOn(env.DB, "prepare");

    await runDueJobs(env, createRegistry([definition]), { clock: () => at(NOW) });

    expect(seen).toHaveLength(BATCH_SIZE);
    expect(batchSpy).toHaveBeenCalledTimes(2);
    // Every statement goes through those two batches: 2 to claim, then one update per job.
    expect(prepareSpy).toHaveBeenCalledTimes(2 + BATCH_SIZE);
  });

  it("logs one line per job, with its id, kind, attempt, status and duration", async () => {
    const ok = recordingJob("ok");
    const failing = recordingJob("flaky", true);
    const done = await insertJob({ kind: "ok", runAt: minutesFromNow(-2) });
    const retried = await insertJob({ kind: "flaky", runAt: minutesFromNow(-1) });

    await runDueJobs(env, createRegistry([ok.definition, failing.definition]), {
      clock: () => at(NOW),
    });

    const info = logSpy.mock.calls.map(([line]) => JSON.parse(String(line)));
    const warn = warnSpy.mock.calls.map(([line]) => JSON.parse(String(line)));
    expect(info).toEqual([
      expect.objectContaining({
        msg: "job run",
        jobId: done,
        kind: "ok",
        attempt: 1,
        status: "done",
        durationMs: expect.any(Number),
      }),
    ]);
    expect(warn).toEqual([
      expect.objectContaining({
        msg: "job run",
        jobId: retried,
        kind: "flaky",
        status: "retrying",
        error: expect.objectContaining({ message: `could not process ${retried}` }),
      }),
    ]);
  });

  it("claims nothing and writes nothing when the queue is empty", async () => {
    const batchSpy = vi.spyOn(env.DB, "batch");

    expect(await runDueJobs(env, createRegistry([]), { clock: () => at(NOW) })).toEqual({
      jobsClaimed: 0,
    });
    expect(batchSpy).toHaveBeenCalledTimes(1);
  });
});
