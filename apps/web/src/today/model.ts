import type { DepositSummary, PlanTask } from "@clean-exit/shared";
import { isOpen } from "../plan/model";
import { formatDate, formatMoney, plural } from "../ui/format";

/**
 * The rules behind the Today screen: the countdown, which Tasks to show and how the Deposit
 * stands. Plain functions, so the screen only wires them to the page.
 */

/** How far away Moving Day is, in words. */
export function countdownLabel(daysLeft: number): string {
  if (daysLeft === 0) return "Moving Day is today";
  if (daysLeft < 0) return `Moved out ${plural(-daysLeft, "day")} ago`;
  return `${plural(daysLeft, "day")} until Moving Day`;
}

/**
 * What Today lists: every open Task already past due, soonest first, then the next few open
 * Tasks from today on. Done and skipped Tasks are left out; snoozed ones count as open.
 */
export function todayTasks<T extends Pick<PlanTask, "status" | "dueDate">>(
  tasks: readonly T[],
  today: string,
  limit = 3,
): { overdue: T[]; next: T[] } {
  const open = tasks.filter(isOpen).sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  return {
    overdue: open.filter((t) => t.dueDate < today),
    next: open.filter((t) => t.dueDate >= today).slice(0, limit),
  };
}

export interface DepositStatus {
  headline: string;
  detail: string;
  /** "late" when the landlord's deadline has passed with nothing back. */
  tone: "waiting" | "late" | "settled";
}

/** Where the Deposit stands, in words, as of today. */
export function depositStatus(deposit: DepositSummary, today: string): DepositStatus {
  const held = deposit.amountCents === null ? "your Deposit" : formatMoney(deposit.amountCents);
  if (deposit.status === "waiting") {
    const late = deposit.dueBy < today;
    return {
      headline: late ? "Your Deposit is late" : "Waiting on your Deposit",
      detail: `Your landlord ${late ? "had" : "has"} until ${formatDate(deposit.dueBy)} to return ${held} or list what they kept.`,
      tone: late ? "late" : "waiting",
    };
  }

  const received = deposit.receivedCents ?? 0;
  const kept = deposit.amountCents === null ? null : deposit.amountCents - received;
  const when = deposit.receivedOn ? ` on ${formatDate(deposit.receivedOn)}` : "";
  const keptLine = kept && kept > 0 ? ` Your landlord kept ${formatMoney(kept)}.` : "";
  return {
    headline: deposit.status === "closed" ? "Deposit settled" : "Deposit received",
    detail: `You got back ${formatMoney(received)}${deposit.amountCents === null ? "" : ` of ${held}`}${when}.${keptLine}`,
    tone: "settled",
  };
}
