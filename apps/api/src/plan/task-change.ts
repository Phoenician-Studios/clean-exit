import type { TaskChange } from "@clean-exit/shared";
import type { task } from "../db/schema";

/** The task columns a change writes. */
export type TaskColumns = Partial<
  Pick<
    typeof task.$inferInsert,
    "status" | "dueDate" | "snoozedUntil" | "skipReason" | "editedByRenter"
  >
>;

export type ChangeResult =
  { ok: true; columns: TaskColumns } | { ok: false; error: "snooze_in_past" };

/**
 * What a Renter's change does to a Task. Only a snooze touches the date, and it marks the
 * Task as edited so a later plan update leaves that date alone. `today` is the Renter's
 * local date; a Task can't be snoozed to a day that has already passed.
 */
export function applyTaskChange(change: TaskChange, today: string): ChangeResult {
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
  }
}
