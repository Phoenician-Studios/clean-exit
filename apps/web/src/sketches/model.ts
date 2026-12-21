import { addDays, daysBetween, type TaskSpec } from "@clean-exit/shared";
import type { Tone } from "../ui";

/**
 * The rules behind the screen sketches: countdowns, phases, grouping and deposit
 * status. Plain functions, so the screens only wire them to the page. The real
 * screens (CE-40, CE-43, CE-50) can move these next to them when they are built.
 */

/** Where a Task came from, for the Plan filter. */
export type TaskOrigin = "core" | "rule" | "library" | "custom";

export type TaskStatus = "open" | "done" | "skipped";

/** A Task as the sketches show it: a generated spec plus what the Renter did with it. */
export interface SketchTask extends Pick<TaskSpec, "title" | "why" | "dueDate" | "optional"> {
  id: string;
  origin: TaskOrigin;
  status: TaskStatus;
}

/** The Phase names from GLOSSARY.md, derived from the days left until Moving Day. */
export type Phase = "Planning" | "Packing" | "Moving week" | "Moving day" | "Settling in";

/** Every Phase, in the order a Move goes through them. */
export const PHASES: readonly Phase[] = [
  "Planning",
  "Packing",
  "Moving week",
  "Moving day",
  "Settling in",
];

/** Each Phase has its own colour, so the Renter can tell where they are at a glance. */
export const PHASE_TONES: Record<Phase, Tone> = {
  Planning: "sky",
  Packing: "violet",
  "Moving week": "sun",
  "Moving day": "coral",
  "Settling in": "accent",
};

/** More than four weeks out is Planning; the last week before Moving Day is Moving week. */
export function phaseFor(daysLeft: number): Phase {
  if (daysLeft < 0) return "Settling in";
  if (daysLeft === 0) return "Moving day";
  if (daysLeft <= 7) return "Moving week";
  if (daysLeft <= 28) return "Packing";
  return "Planning";
}

export function countdownLabel(daysLeft: number): string {
  if (daysLeft === 0) return "Moving Day is today";
  if (daysLeft < 0) return `Moved out ${plural(-daysLeft, "day")} ago`;
  return `${plural(daysLeft, "day")} until Moving Day`;
}

export function plural(n: number, word: string): string {
  return `${n} ${word}${n === 1 ? "" : "s"}`;
}

const DATE_FORMAT = new Intl.DateTimeFormat("en-US", {
  weekday: "short",
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

/** A date as the Renter reads it, for example "Fri, Mar 6". */
export function formatDate(isoDate: string): string {
  return DATE_FORMAT.format(new Date(`${isoDate}T00:00:00Z`));
}

/** The due line on a Task, relative to today when that's clearer than a date. */
export function formatDue(dueDate: string, today: string): string {
  const days = daysBetween(today, dueDate);
  if (days < 0) return `Overdue by ${plural(-days, "day")}`;
  if (days === 0) return "Due today";
  if (days === 1) return "Due tomorrow";
  return `Due ${formatDate(dueDate)}`;
}

/**
 * What the Today screen lists: open Tasks already past due, then the next few open
 * Tasks, soonest first. Done and skipped Tasks are left out.
 */
export function todayTasks(
  tasks: readonly SketchTask[],
  today: string,
  limit = 3,
): { overdue: SketchTask[]; next: SketchTask[] } {
  const open = tasks
    .filter((t) => t.status === "open")
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  return {
    overdue: open.filter((t) => t.dueDate < today),
    next: open.filter((t) => t.dueDate >= today).slice(0, limit),
  };
}

/** The new due date after a snooze. An overdue Task is snoozed from today, not from its old date. */
export function snoozedDate(dueDate: string, today: string, days: number): string {
  return addDays(dueDate < today ? today : dueDate, days);
}

export interface WeekGroup {
  label: string;
  /** The Phase the week starts in, from its earliest Task. */
  phase: Phase;
  tasks: SketchTask[];
}

/** The week a Task falls in, counted back from Moving Day. */
export function weekLabel(dueDate: string, movingDay: string): string {
  const daysBefore = daysBetween(dueDate, movingDay);
  if (daysBefore < 0) return "After Moving Day";
  if (daysBefore < 7) return "Moving week";
  return `${plural(Math.floor(daysBefore / 7), "week")} before Moving Day`;
}

/** Tasks grouped by week, earliest week first, each group sorted by due date. */
export function groupByWeek(tasks: readonly SketchTask[], movingDay: string): WeekGroup[] {
  const groups = new Map<string, SketchTask[]>();
  for (const task of [...tasks].sort((a, b) => a.dueDate.localeCompare(b.dueDate))) {
    const label = weekLabel(task.dueDate, movingDay);
    groups.set(label, [...(groups.get(label) ?? []), task]);
  }
  return [...groups].map(([label, grouped]) => ({
    label,
    // Every group has at least one Task, and they're sorted, so [0] is the earliest.
    phase: phaseFor(daysBetween(grouped[0]!.dueDate, movingDay)),
    tasks: grouped,
  }));
}

/** Tasks from the chosen origins. An empty choice means no filter. */
export function filterByOrigin(
  tasks: readonly SketchTask[],
  origins: ReadonlySet<TaskOrigin>,
): SketchTask[] {
  return origins.size === 0 ? [...tasks] : tasks.filter((t) => origins.has(t.origin));
}

const MONEY_FORMAT = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

export function formatMoney(cents: number): string {
  return MONEY_FORMAT.format(cents / 100);
}

/**
 * Dollars as the Renter typed them ("850", "$1,200.50") in cents, or null when it
 * isn't an amount.
 */
export function parseDollars(text: string): number | null {
  const cleaned = text.trim().replace(/^\$/, "").replace(/,/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  return Math.round(Number(cleaned) * 100);
}

export interface DepositCase {
  /** Null when the Lease Answer is "not stated". */
  amountCents: number | null;
  /** The day the keys went back, or null before then. */
  moveOut: string | null;
  /** Days the landlord has to return it or itemize deductions. */
  returnDays: number;
  /** What came back, or null while waiting. */
  receivedCents: number | null;
}

export type DepositStatus =
  | { kind: "not_moved_out" }
  | { kind: "waiting"; deadline: string; daysLeft: number }
  | { kind: "late"; deadline: string; daysLate: number }
  | { kind: "received_full" }
  | { kind: "partial"; withheldCents: number | null };

/**
 * Where a Deposit stands. The clock starts when the keys go back. A partial return
 * reports how much was kept when the amount is known.
 */
export function depositStatus(deposit: DepositCase, today: string): DepositStatus {
  const { amountCents, moveOut, returnDays, receivedCents } = deposit;
  if (receivedCents !== null) {
    if (amountCents !== null && receivedCents >= amountCents) return { kind: "received_full" };
    return {
      kind: "partial",
      withheldCents: amountCents === null ? null : amountCents - receivedCents,
    };
  }
  if (moveOut === null) return { kind: "not_moved_out" };
  const deadline = addDays(moveOut, returnDays);
  const daysLeft = daysBetween(today, deadline);
  return daysLeft < 0
    ? { kind: "late", deadline, daysLate: -daysLeft }
    : { kind: "waiting", deadline, daysLeft };
}
