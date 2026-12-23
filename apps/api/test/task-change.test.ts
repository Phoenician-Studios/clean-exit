import { describe, expect, it } from "vitest";
import { applyTaskChange } from "../src/plan/task-change";

const TODAY = "2027-03-10";
const CTX = { today: TODAY, origin: "core", movingDay: "2027-04-30" } as const;

describe("applyTaskChange", () => {
  it("checks a Task off and clears any skip reason", () => {
    expect(applyTaskChange({ action: "complete" }, CTX)).toEqual({
      ok: true,
      columns: { status: "done", skipReason: null },
    });
  });

  it("reopens a Task", () => {
    expect(applyTaskChange({ action: "reopen" }, CTX)).toEqual({
      ok: true,
      columns: { status: "open", skipReason: null },
    });
  });

  it("skips a Task with the Renter's reason", () => {
    expect(applyTaskChange({ action: "skip", reason: "No pets after all" }, CTX)).toEqual({
      ok: true,
      columns: { status: "dismissed", skipReason: "No pets after all" },
    });
  });

  it("stores no reason when the Renter gave none, or only spaces trimmed to nothing", () => {
    expect(applyTaskChange({ action: "skip" }, CTX)).toMatchObject({
      columns: { skipReason: null },
    });
    expect(applyTaskChange({ action: "skip", reason: "" }, CTX)).toMatchObject({
      columns: { skipReason: null },
    });
  });

  it("snoozes to a later date, moving only the date and marking the Task edited", () => {
    expect(applyTaskChange({ action: "snooze", until: "2027-03-14" }, CTX)).toEqual({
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
    expect(applyTaskChange({ action: "snooze", until: TODAY }, CTX).ok).toBe(true);
  });

  it("refuses to snooze to a day that has passed", () => {
    expect(applyTaskChange({ action: "snooze", until: "2027-03-09" }, CTX)).toEqual({
      ok: false,
      error: "snooze_in_past",
    });
  });

  describe("edit", () => {
    const custom = { ...CTX, origin: "custom" } as const;
    const edit = { action: "edit", title: "Call the gas company", dueDate: "2027-04-23" } as const;

    it("rewrites a Custom Task's title, date and notes, counted from Moving Day", () => {
      expect(applyTaskChange({ ...edit, notes: "Account number is on the bill" }, custom)).toEqual({
        ok: true,
        columns: {
          title: "Call the gas company",
          why: "",
          howTo: "Account number is on the bill",
          anchor: "moving_day",
          offsetDays: -7,
          dueDate: "2027-04-23",
          editedByRenter: true,
        },
      });
    });

    it("clears the notes when none are given", () => {
      expect(applyTaskChange(edit, custom)).toMatchObject({ columns: { howTo: "" } });
    });

    it("won't edit a Task the Renter didn't write", () => {
      for (const origin of ["core", "rule", "library"] as const) {
        expect(applyTaskChange(edit, { ...CTX, origin })).toEqual({
          ok: false,
          error: "not_editable",
        });
      }
    });

    it("won't move a Custom Task to a day that has passed", () => {
      expect(applyTaskChange({ ...edit, dueDate: "2027-03-09" }, custom)).toEqual({
        ok: false,
        error: "due_in_past",
      });
    });
  });
});
