import { describe, expect, it } from "vitest";
import {
  countdownLabel,
  depositStatus,
  filterByOrigin,
  formatDue,
  formatMoney,
  groupByWeek,
  parseDollars,
  PHASE_TONES,
  PHASES,
  phaseFor,
  snoozedDate,
  todayTasks,
  weekLabel,
  type DepositCase,
  type SketchTask,
} from "./model";

function task(id: string, dueDate: string, extra: Partial<SketchTask> = {}): SketchTask {
  return {
    id,
    title: id,
    why: "Because.",
    dueDate,
    optional: false,
    origin: "core",
    status: "open",
    ...extra,
  };
}

describe("phaseFor", () => {
  it.each([
    [60, "Planning"],
    [29, "Planning"],
    [28, "Packing"],
    [8, "Packing"],
    [7, "Moving week"],
    [1, "Moving week"],
    [0, "Moving day"],
    [-1, "Settling in"],
  ] as const)("%i days left is %s", (days, phase) => {
    expect(phaseFor(days)).toBe(phase);
  });
});

describe("PHASE_TONES", () => {
  it("gives every Phase its own colour", () => {
    const tones = PHASES.map((p) => PHASE_TONES[p]);
    expect(new Set(tones).size).toBe(PHASES.length);
  });
});

describe("countdownLabel", () => {
  it("counts down, says today and counts up after Moving Day", () => {
    expect(countdownLabel(26)).toBe("26 days until Moving Day");
    expect(countdownLabel(1)).toBe("1 day until Moving Day");
    expect(countdownLabel(0)).toBe("Moving Day is today");
    expect(countdownLabel(-1)).toBe("Moved out 1 day ago");
  });
});

describe("formatDue", () => {
  const today = "2027-06-02";

  it("says overdue for past dates", () => {
    expect(formatDue("2027-05-31", today)).toBe("Overdue by 2 days");
    expect(formatDue("2027-06-01", today)).toBe("Overdue by 1 day");
  });

  it("says today and tomorrow, then the date", () => {
    expect(formatDue(today, today)).toBe("Due today");
    expect(formatDue("2027-06-03", today)).toBe("Due tomorrow");
    expect(formatDue("2027-06-11", today)).toBe("Due Fri, Jun 11");
  });

  it("is not shifted by the time zone across a month end", () => {
    expect(formatDue("2027-07-01", "2027-06-29")).toBe("Due Thu, Jul 1");
  });
});

describe("todayTasks", () => {
  const today = "2027-06-02";
  const tasks = [
    task("later", "2027-06-20"),
    task("done", "2027-05-01", { status: "done" }),
    task("overdue", "2027-05-30"),
    task("skipped", "2027-06-03", { status: "skipped" }),
    task("due_today", today),
    task("soon", "2027-06-05"),
    task("next_week", "2027-06-09"),
  ];

  it("lists open overdue tasks first and the next three open ones, soonest first", () => {
    const { overdue, next } = todayTasks(tasks, today);
    expect(overdue.map((t) => t.id)).toEqual(["overdue"]);
    expect(next.map((t) => t.id)).toEqual(["due_today", "soon", "next_week"]);
  });

  it("returns nothing when every task is done", () => {
    const done = tasks.map((t) => ({ ...t, status: "done" as const }));
    expect(todayTasks(done, today)).toEqual({ overdue: [], next: [] });
  });
});

describe("snoozedDate", () => {
  it("moves a future task from its own date", () => {
    expect(snoozedDate("2027-06-10", "2027-06-02", 3)).toBe("2027-06-13");
  });

  it("moves an overdue task from today, so it isn't still overdue", () => {
    expect(snoozedDate("2027-05-29", "2027-06-02", 3)).toBe("2027-06-05");
  });
});

describe("groupByWeek", () => {
  const movingDay = "2027-06-28";

  it("labels weeks counted back from Moving Day", () => {
    expect(weekLabel("2027-06-28", movingDay)).toBe("Moving week");
    expect(weekLabel("2027-06-22", movingDay)).toBe("Moving week");
    expect(weekLabel("2027-06-21", movingDay)).toBe("1 week before Moving Day");
    expect(weekLabel("2027-05-01", movingDay)).toBe("8 weeks before Moving Day");
    expect(weekLabel("2027-06-29", movingDay)).toBe("After Moving Day");
  });

  it("groups earliest week first, in date order inside each week", () => {
    const groups = groupByWeek(
      [task("c", "2027-06-27"), task("a", "2027-06-10"), task("b", "2027-06-25")],
      movingDay,
    );
    expect(groups.map((g) => [g.label, g.tasks.map((t) => t.id)])).toEqual([
      ["2 weeks before Moving Day", ["a"]],
      ["Moving week", ["b", "c"]],
    ]);
  });

  it("gives each week the Phase of its earliest task", () => {
    const groups = groupByWeek(
      [
        task("plan", "2027-05-01"),
        task("pack", "2027-06-10"),
        task("day", "2027-06-28"),
        task("after", "2027-07-02"),
      ],
      movingDay,
    );
    expect(groups.map((g) => [g.label, g.phase])).toEqual([
      ["8 weeks before Moving Day", "Planning"],
      ["2 weeks before Moving Day", "Packing"],
      ["Moving week", "Moving day"],
      ["After Moving Day", "Settling in"],
    ]);
  });

  it("returns no groups for no tasks", () => {
    expect(groupByWeek([], movingDay)).toEqual([]);
  });
});

describe("filterByOrigin", () => {
  const tasks = [
    task("a", "2027-06-01", { origin: "core" }),
    task("b", "2027-06-01", { origin: "custom" }),
  ];

  it("keeps every task when nothing is chosen", () => {
    expect(filterByOrigin(tasks, new Set())).toHaveLength(2);
  });

  it("keeps only the chosen origins", () => {
    expect(filterByOrigin(tasks, new Set(["custom"])).map((t) => t.id)).toEqual(["b"]);
  });
});

describe("formatMoney", () => {
  it("formats cents as dollars", () => {
    expect(formatMoney(120_000)).toBe("$1,200.00");
    expect(formatMoney(0)).toBe("$0.00");
  });
});

describe("parseDollars", () => {
  it("reads whole and decimal amounts, with or without $ and commas", () => {
    expect(parseDollars("850")).toBe(85_000);
    expect(parseDollars(" $1,200.50 ")).toBe(120_050);
    expect(parseDollars("0")).toBe(0);
  });

  it("rejects anything that isn't an amount", () => {
    for (const text of ["", "12OO", "-5", "1.234", "ten"]) expect(parseDollars(text)).toBeNull();
  });
});

describe("depositStatus", () => {
  const base: DepositCase = {
    amountCents: 120_000,
    moveOut: "2027-06-28",
    returnDays: 30,
    receivedCents: null,
  };

  it("waits for the keys to go back before the clock starts", () => {
    expect(depositStatus({ ...base, moveOut: null }, "2027-06-02")).toEqual({
      kind: "not_moved_out",
    });
  });

  it("counts down to the return deadline", () => {
    expect(depositStatus(base, "2027-07-10")).toEqual({
      kind: "waiting",
      deadline: "2027-07-28",
      daysLeft: 18,
    });
    expect(depositStatus(base, "2027-07-28")).toMatchObject({ kind: "waiting", daysLeft: 0 });
  });

  it("is late the day after the deadline", () => {
    expect(depositStatus(base, "2027-07-29")).toEqual({
      kind: "late",
      deadline: "2027-07-28",
      daysLate: 1,
    });
  });

  it("is full when everything came back, and partial with the amount kept otherwise", () => {
    expect(depositStatus({ ...base, receivedCents: 120_000 }, "2027-07-10")).toEqual({
      kind: "received_full",
    });
    expect(depositStatus({ ...base, receivedCents: 85_000 }, "2027-07-10")).toEqual({
      kind: "partial",
      withheldCents: 35_000,
    });
    expect(depositStatus({ ...base, receivedCents: 0 }, "2027-07-10")).toEqual({
      kind: "partial",
      withheldCents: 120_000,
    });
  });

  it("can't say how much was kept when the deposit amount is not stated", () => {
    expect(
      depositStatus({ ...base, amountCents: null, receivedCents: 50_000 }, "2027-07-10"),
    ).toEqual({ kind: "partial", withheldCents: null });
  });
});
