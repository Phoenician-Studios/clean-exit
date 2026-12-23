import { describe, expect, it } from "vitest";
import type { PlanTask } from "@clean-exit/shared";
import {
  currentMove,
  dueLabel,
  isOpen,
  localToday,
  progress,
  splitOverdue,
  suggestedSnoozeDate,
  withChange,
} from "./model";

const TODAY = "2027-03-01";

function task(id: string, dueDate: string, status: PlanTask["status"] = "open") {
  return { id, dueDate, status };
}

describe("localToday", () => {
  it("uses the device's local date", () => {
    expect(localToday(new Date(2027, 0, 5, 23, 59))).toBe("2027-01-05");
    expect(localToday(new Date(2027, 11, 31, 0, 0))).toBe("2027-12-31");
  });
});

describe("isOpen", () => {
  it("counts open and snoozed Tasks as still to do", () => {
    expect(isOpen({ status: "open" })).toBe(true);
    expect(isOpen({ status: "snoozed" })).toBe(true);
    expect(isOpen({ status: "done" })).toBe(false);
    expect(isOpen({ status: "dismissed" })).toBe(false);
  });
});

describe("splitOverdue", () => {
  it("pulls out open Tasks past due, soonest first", () => {
    const tasks = [
      task("later", "2027-02-27"),
      task("earlier", "2027-02-20", "snoozed"),
      task("today", TODAY),
      task("future", "2027-03-09"),
    ];
    const { overdue, rest } = splitOverdue(tasks, TODAY);
    expect(overdue.map((t) => t.id)).toEqual(["earlier", "later"]);
    expect(rest.map((t) => t.id)).toEqual(["today", "future"]);
  });

  it("never calls a done or skipped Task overdue", () => {
    const { overdue } = splitOverdue(
      [task("done", "2027-01-01", "done"), task("skipped", "2027-01-01", "dismissed")],
      TODAY,
    );
    expect(overdue).toEqual([]);
  });

  it("returns two empty lists for an empty Plan", () => {
    expect(splitOverdue([], TODAY)).toEqual({ overdue: [], rest: [] });
  });
});

describe("dueLabel", () => {
  it("says done or skipped instead of a date", () => {
    expect(dueLabel(task("a", "2027-01-01", "done"), TODAY)).toBe("Done");
    expect(dueLabel(task("a", "2027-01-01", "dismissed"), TODAY)).toBe("Skipped");
  });

  it("says how soon an open Task is due, or how late it is", () => {
    expect(dueLabel(task("a", "2027-03-02"), TODAY)).toBe("Due tomorrow");
    expect(dueLabel(task("a", "2027-02-26"), TODAY)).toBe("Overdue by 3 days");
  });

  it("notes that a Task was snoozed", () => {
    expect(dueLabel(task("a", TODAY, "snoozed"), TODAY)).toBe("Snoozed. Due today");
  });
});

describe("progress", () => {
  it("counts done Tasks and leaves skipped ones out of the total", () => {
    const tasks = [
      task("a", TODAY, "done"),
      task("b", TODAY),
      task("c", TODAY, "dismissed"),
      task("d", TODAY, "snoozed"),
    ];
    expect(progress(tasks)).toEqual({ done: 1, total: 3 });
  });

  it("is zero of zero for an empty Plan", () => {
    expect(progress([])).toEqual({ done: 0, total: 0 });
  });
});

describe("currentMove", () => {
  it("picks the soonest Move that hasn't closed", () => {
    const moves = [
      { id: "next-year", movingDay: "2028-01-01", status: "planning" as const },
      { id: "closed", movingDay: "2026-06-01", status: "closed" as const },
      { id: "soon", movingDay: "2027-04-01", status: "planning" as const },
    ];
    expect(currentMove(moves)?.id).toBe("soon");
  });

  it("falls back to the latest Move when every one has closed", () => {
    const moves = [
      { id: "old", movingDay: "2025-06-01", status: "closed" as const },
      { id: "newer", movingDay: "2026-06-01", status: "closed" as const },
    ];
    expect(currentMove(moves)?.id).toBe("newer");
  });

  it("has nothing to pick without Moves", () => {
    expect(currentMove([])).toBeUndefined();
  });
});

describe("suggestedSnoozeDate", () => {
  it("suggests three days after a Task that isn't due yet", () => {
    expect(suggestedSnoozeDate("2027-03-10", TODAY)).toBe("2027-03-13");
  });

  it("counts from today for an overdue Task, so the suggestion isn't in the past", () => {
    expect(suggestedSnoozeDate("2027-02-01", TODAY)).toBe("2027-03-04");
  });
});

describe("withChange", () => {
  const open: PlanTask = {
    id: "t",
    origin: "core",
    title: "T",
    why: "W",
    howTo: "H",
    dueDate: "2027-03-05",
    optional: false,
    status: "open",
    skipReason: null,
    editedByRenter: false,
  };

  it("checks off and reopens, clearing a skip reason", () => {
    expect(withChange(open, { action: "complete" })).toMatchObject({ status: "done" });
    const skipped = { ...open, status: "dismissed" as const, skipReason: "No" };
    expect(withChange(skipped, { action: "reopen" })).toMatchObject({
      status: "open",
      skipReason: null,
    });
  });

  it("skips with or without a reason", () => {
    expect(withChange(open, { action: "skip", reason: "Not needed" })).toMatchObject({
      status: "dismissed",
      skipReason: "Not needed",
    });
    expect(withChange(open, { action: "skip" }).skipReason).toBeNull();
  });

  it("snoozes to the new date and marks the Task edited", () => {
    expect(withChange(open, { action: "snooze", until: "2027-03-09" })).toMatchObject({
      status: "snoozed",
      dueDate: "2027-03-09",
      editedByRenter: true,
    });
  });
});
