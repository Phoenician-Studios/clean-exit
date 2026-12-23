import { describe, expect, it } from "vitest";
import { IsoDate } from "./iso-date";
import { SKIP_REASON_MAX_LENGTH, TaskChange } from "./task-api";

describe("IsoDate", () => {
  it("accepts a real date", () => {
    expect(IsoDate.parse("2027-02-28")).toBe("2027-02-28");
  });

  it.each(["2027-02-30", "2027-2-3", "03/01/2027", ""])("rejects %j", (value) => {
    expect(IsoDate.safeParse(value).success).toBe(false);
  });
});

describe("TaskChange", () => {
  it("accepts each action", () => {
    expect(TaskChange.parse({ action: "complete" })).toEqual({ action: "complete" });
    expect(TaskChange.parse({ action: "reopen" })).toEqual({ action: "reopen" });
    expect(TaskChange.parse({ action: "snooze", until: "2027-03-01" })).toEqual({
      action: "snooze",
      until: "2027-03-01",
    });
  });

  it("trims a skip reason and allows leaving it out", () => {
    expect(TaskChange.parse({ action: "skip", reason: "  Landlord said no need " })).toEqual({
      action: "skip",
      reason: "Landlord said no need",
    });
    expect(TaskChange.parse({ action: "skip" })).toEqual({ action: "skip" });
  });

  it("refuses a skip reason that is too long", () => {
    const reason = "x".repeat(SKIP_REASON_MAX_LENGTH + 1);
    expect(TaskChange.safeParse({ action: "skip", reason }).success).toBe(false);
  });

  it("refuses a snooze without a valid date", () => {
    expect(TaskChange.safeParse({ action: "snooze" }).success).toBe(false);
    expect(TaskChange.safeParse({ action: "snooze", until: "next week" }).success).toBe(false);
  });

  it("refuses an action it doesn't know", () => {
    expect(TaskChange.safeParse({ action: "delete" }).success).toBe(false);
  });
});
