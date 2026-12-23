import { z } from "zod";
import { CustomTaskFields } from "./add-task-api";
import { IsoDate } from "./iso-date";
import { TaskOrigin, TaskStatus } from "./task-status";

/** The longest reason a Renter can give for skipping a Task. */
export const SKIP_REASON_MAX_LENGTH = 200;

/** One Task as the Plan screen shows it. */
export const PlanTask = z.object({
  id: z.string(),
  origin: TaskOrigin,
  title: z.string(),
  why: z.string(),
  howTo: z.string(),
  dueDate: IsoDate,
  optional: z.boolean(),
  status: TaskStatus,
  /** Why the Renter skipped it, when they said. Only set on a dismissed Task. */
  skipReason: z.string().nullable(),
  /** True once the Renter has changed the Task, so a plan update leaves it alone. */
  editedByRenter: z.boolean(),
});
export type PlanTask = z.infer<typeof PlanTask>;

/** GET /moves/{id}/tasks: every Task in a Move's Plan, with the date they count back from. */
export const PlanResponse = z.object({
  moveId: z.string(),
  movingDay: IsoDate,
  /**
   * The Renter's IANA time zone. "Today", and so what is overdue and how early a Task can be
   * snoozed to, is the date there, on the screen and in the API alike.
   */
  timeZone: z.string(),
  tasks: z.array(PlanTask),
});
export type PlanResponse = z.infer<typeof PlanResponse>;

/**
 * PATCH /tasks/{id}: what the Renter did to a Task. Skipping sets its status to dismissed.
 * Snoozing moves only that Task to a new date, today or later, and marks it as edited.
 * Reopening undoes a check-off or a skip. Editing rewrites a Custom Task's title, date and
 * notes; other Tasks can't be edited.
 */
export const TaskChange = z.discriminatedUnion("action", [
  z.object({ action: z.literal("complete") }),
  z.object({ action: z.literal("reopen") }),
  z.object({
    action: z.literal("skip"),
    reason: z.string().trim().max(SKIP_REASON_MAX_LENGTH).optional(),
  }),
  z.object({ action: z.literal("snooze"), until: IsoDate }),
  CustomTaskFields.extend({ action: z.literal("edit") }),
]);
export type TaskChange = z.infer<typeof TaskChange>;
