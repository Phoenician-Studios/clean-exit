import {
  addDays,
  daysBetween,
  type MoveSummary,
  type PlanTask,
  type TaskChange,
  type TaskOrigin,
} from "@clean-exit/shared";
import { phaseFor, type Phase } from "../move/phase";
import { formatDue, plural } from "../ui/format";

/**
 * The rules behind the Plan screen: grouping, overdue Tasks, labels and counts. Plain
 * functions, so the screen only wires them to the page.
 */

export interface WeekGroup<T> {
  label: string;
  /** The Phase the week starts in, from its earliest Task. */
  phase: Phase;
  tasks: T[];
}

/** The week a Task falls in, counted back from Moving Day. */
export function weekLabel(dueDate: string, movingDay: string): string {
  const daysBefore = daysBetween(dueDate, movingDay);
  if (daysBefore < 0) return "After Moving Day";
  if (daysBefore < 7) return "Moving week";
  return `${plural(Math.floor(daysBefore / 7), "week")} before Moving Day`;
}

/** Tasks grouped by week, earliest week first, each group sorted by due date. */
export function groupByWeek<T extends { dueDate: string }>(
  tasks: readonly T[],
  movingDay: string,
): WeekGroup<T>[] {
  const groups = new Map<string, T[]>();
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
export function filterByOrigin<T extends { origin: TaskOrigin }>(
  tasks: readonly T[],
  origins: ReadonlySet<TaskOrigin>,
): T[] {
  return origins.size === 0 ? [...tasks] : tasks.filter((t) => origins.has(t.origin));
}

/** Today's date where the Renter is, as YYYY-MM-DD, from the device's clock and time zone. */
export function localToday(now: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** Open or snoozed: still something to do. */
export function isOpen(task: Pick<PlanTask, "status">): boolean {
  return task.status === "open" || task.status === "snoozed";
}

/**
 * Splits a Plan into the open Tasks already past due, soonest first, and everything else.
 * The Plan screen shows the overdue ones on their own at the top.
 */
export function splitOverdue<T extends Pick<PlanTask, "status" | "dueDate">>(
  tasks: readonly T[],
  today: string,
): { overdue: T[]; rest: T[] } {
  const overdue: T[] = [];
  const rest: T[] = [];
  for (const task of tasks) (isOpen(task) && task.dueDate < today ? overdue : rest).push(task);
  overdue.sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  return { overdue, rest };
}

/** The date line on a Task: done, skipped, or how soon it's due. */
export function dueLabel(task: Pick<PlanTask, "status" | "dueDate">, today: string): string {
  if (task.status === "done") return "Done";
  if (task.status === "dismissed") return "Skipped";
  const due = formatDue(task.dueDate, today);
  return task.status === "snoozed" ? `Snoozed. ${due}` : due;
}

/** How many Tasks are done out of those still counted. Skipped Tasks don't count. */
export function progress(tasks: readonly Pick<PlanTask, "status">[]): {
  done: number;
  total: number;
} {
  const counted = tasks.filter((t) => t.status !== "dismissed");
  return { done: counted.filter((t) => t.status === "done").length, total: counted.length };
}

/** The Move whose Plan to show: the next one still to happen, else the latest. */
export function currentMove<T extends Pick<MoveSummary, "status" | "movingDay">>(
  moves: readonly T[],
): T | undefined {
  const sorted = [...moves].sort((a, b) => a.movingDay.localeCompare(b.movingDay));
  return sorted.find((m) => m.status !== "closed") ?? sorted.at(-1);
}

/** Where the snooze date picker starts: three days on, counted from today if it's overdue. */
export function suggestedSnoozeDate(dueDate: string, today: string): string {
  return addDays(dueDate < today ? today : dueDate, 3);
}

/**
 * How a Task looks once a change saves, so the screen can show it straight away. The API's
 * answer replaces it when it arrives; if the save fails, the screen puts the old Task back.
 */
export function withChange(task: PlanTask, change: TaskChange): PlanTask {
  switch (change.action) {
    case "complete":
      return { ...task, status: "done", skipReason: null };
    case "reopen":
      return { ...task, status: "open", skipReason: null };
    case "skip":
      return { ...task, status: "dismissed", skipReason: change.reason || null };
    case "snooze":
      return { ...task, status: "snoozed", dueDate: change.until, editedByRenter: true };
  }
}
