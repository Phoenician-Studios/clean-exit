import { describe, expect, it } from "vitest";
import { applyTaskChange } from "../src/plan/task-change";

const TODAY = "2027-03-10";

describe("applyTaskChange", () => {
  it("checks a Task off and clears any skip reason", () => {
    expect(applyTaskChange({ action: "complete" }, TODAY)).toEqual({
      ok: true,
      columns: { status: "done", skipReason: null },
    });
  });

  it("reopens a Task", () => {
    expect(applyTaskChange({ action: "reopen" }, TODAY)).toEqual({
      ok: true,
      columns: { status: "open", skipReason: null },
    });
  });

  it("skips a Task with the Renter's reason", () => {
    expect(applyTaskChange({ action: "skip", reason: "No pets after all" }, TODAY)).toEqual({
      ok: true,
      columns: { status: "dismissed", skipReason: "No pets after all" },
    });
  });

  it("stores no reason when the Renter gave none, or only spaces trimmed to nothing", () => {
    expect(applyTaskChange({ action: "skip" }, TODAY)).toMatchObject({
      columns: { skipReason: null },
    });
    expect(applyTaskChange({ action: "skip", reason: "" }, TODAY)).toMatchObject({
      columns: { skipReason: null },
    });
  });

  it("snoozes to a later date, moving only the date and marking the Task edited", () => {
    expect(applyTaskChange({ action: "snooze", until: "2027-03-14" }, TODAY)).toEqual({
      ok: true,
      columns: {
        status: "snoozed",
        dueDate: "2027-03-14",
        snoozedUntil: "2027-03-14",
        editedByRenter: true,
      },
    });
  });

  it("allows snoozing to today", () => {
    expect(applyTaskChange({ action: "snooze", until: TODAY }, TODAY).ok).toBe(true);
  });

  it("refuses to snooze to a day that has passed", () => {
    expect(applyTaskChange({ action: "snooze", until: "2027-03-09" }, TODAY)).toEqual({
      ok: false,
      error: "snooze_in_past",
    });
  });
});
