import { describe, expect, it } from "vitest";
import { afterFailure, claimExpiry, errorSummary, MAX_ATTEMPTS } from "../src/jobs/retry";

const NOW = new Date("2026-12-23T12:00:00.000Z");
const minutesLater = (m: number) => new Date(NOW.getTime() + m * 60_000);

describe("afterFailure", () => {
  it.each([
    [1, 5],
    [2, 15],
    [3, 45],
    [4, 135],
  ])("retries after attempt %i in %i minutes", (attempt, minutes) => {
    expect(afterFailure(attempt, NOW)).toEqual({ status: "queued", runAt: minutesLater(minutes) });
  });

  it("gives up after the fifth attempt", () => {
    expect(MAX_ATTEMPTS).toBe(5);
    expect(afterFailure(5, NOW)).toEqual({ status: "failed" });
  });

  it("stays given up if a job somehow ran more often", () => {
    expect(afterFailure(7, NOW)).toEqual({ status: "failed" });
  });

  it("treats an attempt count of zero like a first attempt", () => {
    expect(afterFailure(0, NOW)).toEqual({ status: "queued", runAt: minutesLater(5) });
  });
});

describe("claimExpiry", () => {
  it("is 20 minutes before now, longer than a cron run can last", () => {
    expect(claimExpiry(NOW)).toEqual(minutesLater(-20));
  });
});

describe("errorSummary", () => {
  it("keeps the error's name and message", () => {
    expect(errorSummary(new TypeError("bad id"))).toBe("TypeError: bad id");
  });

  it("stringifies values that aren't errors", () => {
    expect(errorSummary("timed out")).toBe("timed out");
    expect(errorSummary(undefined)).toBe("undefined");
  });

  it("cuts very long messages to 1000 characters", () => {
    const summary = errorSummary(new Error("x".repeat(5000)));
    expect(summary).toHaveLength(1000);
    expect(summary.endsWith("…")).toBe(true);
  });
});
