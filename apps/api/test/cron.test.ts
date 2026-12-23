import { createExecutionContext, createScheduledController, env } from "cloudflare:test";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import worker from "../src/index";
import { runCron } from "../src/observability/cron";
import { clearData } from "./seed-helpers";

beforeEach(async () => {
  await clearData();
});

afterEach(() => {
  vi.restoreAllMocks();
});

function lines(spy: { mock: { calls: unknown[][] } }): Record<string, unknown>[] {
  return spy.mock.calls.map(([line]) => JSON.parse(String(line)));
}

describe("cron logging", () => {
  it("writes one line per scheduled run", async () => {
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    const controller = createScheduledController({ cron: "*/5 * * * *", scheduledTime: 0 });

    await worker.scheduled(controller, env, createExecutionContext());

    expect(lines(logSpy)).toEqual([
      expect.objectContaining({
        level: "info",
        msg: "cron run",
        cron: "*/5 * * * *",
        status: "ok",
        jobsClaimed: 0,
        durationMs: expect.any(Number),
      }),
    ]);
  });

  it("logs a failed run with its error and rethrows", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    await expect(
      runCron("*/5 * * * *", async () => {
        throw new Error("job table locked");
      }),
    ).rejects.toThrow("job table locked");

    expect(lines(errorSpy)).toEqual([
      expect.objectContaining({
        level: "error",
        msg: "cron run",
        status: "failed",
        error: expect.objectContaining({ message: "job table locked" }),
      }),
    ]);
  });
});
