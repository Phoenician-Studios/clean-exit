import type { TaskChange, TaskOrigin } from "@clean-exit/shared";
import type { task } from "../db/schema";
import { customTaskColumns } from "./new-task";

/** The task columns a change writes. */
export type TaskColumns = Partial<
  Pick<
    typeof task.$inferInsert,
    | "status"
    | "dueDate"
    | "snoozedUntil"
    | "skipReason"
    | "editedByRenter"
    | "title"
    | "why"
    | "howTo"
    | "anchor"
    | "offsetDays"
  >
>;

export type ChangeError = "snooze_in_past" | "due_in_past" | "not_editable";
export type ChangeResult = { ok: true; columns: TaskColumns } | { ok: false; error: ChangeError };

/** What a change needs to know about the Task and the day. */
export interface ChangeContext {
  /** The Renter's local date. A Task can't be moved to a day that has already passed. */
  today: string;
  origin: TaskOrigin;
  movingDay: string;
}

/**
 * What a Renter's change does to a Task. A snooze or an edit moves the date, and marks the
 * Task as edited so a later plan update leaves that date alone. Only a Custom Task can be
 * edited.
 */
export function applyTaskChange(change: TaskChange, ctx: ChangeContext): ChangeResult {
  const { today } = ctx;
  switch (change.action) {
    case "complete":
      return { ok: true, columns: { status: "done", skipReason: null } };
    case "reopen":
      return { ok: true, columns: { status: "open", skipReason: null } };
    case "skip":
      return { ok: true, columns: { status: "dismissed", skipReason: change.reason || null } };
    case "snooze":
      if (change.until < today) return { ok: false, error: "snooze_in_past" };
      return {
        ok: true,
        columns: {
          status: "snoozed",
          dueDate: change.until,
          snoozedUntil: change.until,
          editedByRenter: true,
        },
      };
    case "edit": {
      if (ctx.origin !== "custom") return { ok: false, error: "not_editable" };
      if (change.dueDate < today) return { ok: false, error: "due_in_past" };
      return { ok: true, columns: customTaskColumns(change, ctx.movingDay) };
    }
  }
}
