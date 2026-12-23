import { addDays, daysBetween, type TaskSpec } from "@clean-exit/shared";
import { plural } from "../ui/format";

// Rules the real screens share now live with them. Re-exported so the sketches keep one import.
export { PHASES, PHASE_TONES, phaseFor, type Phase } from "../move/phase";
export { filterByOrigin, groupByWeek, weekLabel, type WeekGroup } from "../plan/model";
export { formatDate, formatDue, plural } from "../ui/format";

/**
 * The rules behind the screen sketches: countdowns, phases, grouping and deposit
 * status. Plain functions, so the screens only wire them to the page. The Today and
 * Deposit screens (CE-43, CE-50) can move theirs out when they are built.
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

export function countdownLabel(daysLeft: number): string {
  if (daysLeft === 0) return "Moving Day is today";
  if (daysLeft < 0) return `Moved out ${plural(-daysLeft, "day")} ago`;
  return `${plural(daysLeft, "day")} until Moving Day`;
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
