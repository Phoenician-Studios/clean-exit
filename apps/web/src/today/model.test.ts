import type { DepositSummary } from "@clean-exit/shared";
import { describe, expect, it } from "vitest";
import { countdownLabel, depositStatus, todayTasks } from "./model";

const TODAY = "2027-03-01";

describe("countdownLabel", () => {
  it("counts down, says today and counts up after Moving Day", () => {
    expect(countdownLabel(26)).toBe("26 days until Moving Day");
    expect(countdownLabel(1)).toBe("1 day until Moving Day");
    expect(countdownLabel(0)).toBe("Moving Day is today");
    expect(countdownLabel(-1)).toBe("Moved out 1 day ago");
  });
});

describe("todayTasks", () => {
  const task = (id: string, dueDate: string, status = "open" as const) => ({ id, dueDate, status });

  it("lists every overdue Task, then the next three from today, soonest first", () => {
    const tasks = [
      task("later", "2027-03-20"),
      task("late-2", "2027-02-27"),
      task("today", TODAY),
      task("soon", "2027-03-03"),
      task("late-1", "2027-02-20"),
      task("next", "2027-03-05"),
    ];
    const { overdue, next } = todayTasks(tasks, TODAY);
    expect(overdue.map((t) => t.id)).toEqual(["late-1", "late-2"]);
    expect(next.map((t) => t.id)).toEqual(["today", "soon", "next"]);
  });

  it("leaves out done and skipped Tasks but keeps snoozed ones", () => {
    const tasks = [
      { id: "done", dueDate: "2027-02-20", status: "done" as const },
      { id: "skipped", dueDate: "2027-03-02", status: "dismissed" as const },
      { id: "snoozed", dueDate: "2027-03-04", status: "snoozed" as const },
    ];
    expect(todayTasks(tasks, TODAY)).toEqual({ overdue: [], next: [tasks[2]] });
  });
});

describe("depositStatus", () => {
  const waiting: DepositSummary = {
    amountCents: 120000,
    movedOutOn: "2027-01-31",
    dueBy: "2027-03-02",
    receivedCents: null,
    receivedOn: null,
    status: "waiting",
  };

  it("says how long the landlord has, up to and including the last day", () => {
    expect(depositStatus(waiting, TODAY)).toEqual({
      headline: "Waiting on your Deposit",
      detail: "Your landlord has until Tue, Mar 2 to return $1,200.00 or list what they kept.",
      tone: "waiting",
    });
    expect(depositStatus(waiting, "2027-03-02").tone).toBe("waiting");
  });

  it("says the Deposit is late once the deadline has passed", () => {
    expect(depositStatus(waiting, "2027-03-03")).toMatchObject({
      headline: "Your Deposit is late",
      detail: "Your landlord had until Tue, Mar 2 to return $1,200.00 or list what they kept.",
      tone: "late",
    });
  });

  it("says what came back and what the landlord kept", () => {
    const received = {
      ...waiting,
      status: "received" as const,
      receivedCents: 90000,
      receivedOn: "2027-02-25",
    };
    expect(depositStatus(received, TODAY)).toEqual({
      headline: "Deposit received",
      detail: "You got back $900.00 of $1,200.00 on Thu, Feb 25. Your landlord kept $300.00.",
      tone: "settled",
    });
    const full = { ...received, status: "closed" as const, receivedCents: 120000 };
    expect(depositStatus(full, TODAY)).toMatchObject({
      headline: "Deposit settled",
      detail: "You got back $1,200.00 of $1,200.00 on Thu, Feb 25.",
    });
  });

  it("copes with an amount the lease doesn't state", () => {
    const notStated = { ...waiting, amountCents: null };
    expect(depositStatus(notStated, TODAY).detail).toContain("to return your Deposit");
    const received = {
      ...notStated,
      status: "received" as const,
      receivedCents: 50000,
      receivedOn: null,
    };
    expect(depositStatus(received, TODAY).detail).toBe("You got back $500.00.");
  });
});
