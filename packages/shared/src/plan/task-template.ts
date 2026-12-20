import { z } from "zod";
import { LeaseQuestionKey } from "../lease/answers";

/**
 * The date a Task counts from. Changing one of these dates reschedules exactly the
 * Tasks anchored to it. move_out is the day the keys go back; until the Renter sets
 * it, it equals Moving Day.
 */
export const TaskAnchor = z.enum(["moving_day", "lease_end", "move_out"]);
export type TaskAnchor = z.infer<typeof TaskAnchor>;

/** Facts about a Move, collected at setup, that Rules can read. */
export const MoveFact = z.enum([
  "has_pets",
  "state_change",
  "distance_over_100_miles",
  "new_home_known",
]);
export type MoveFact = z.infer<typeof MoveFact>;

/** Something that changes a Task's date or wording. */
export const TaskAdjustment = z.discriminatedUnion("source", [
  z.object({
    source: z.literal("lease_answer"),
    key: LeaseQuestionKey,
    /** What the answer changes. */
    effect: z.string().min(1),
    /** What happens when the Renter marks the answer "not stated". */
    whenNotStated: z.string().min(1),
  }),
  z.object({
    source: z.literal("move_fact"),
    key: MoveFact,
    effect: z.string().min(1),
  }),
]);
export type TaskAdjustment = z.infer<typeof TaskAdjustment>;

export const TaskTemplate = z.object({
  /** Stable id, referenced by Rules and by lease questions' usedBy. */
  id: z.string().regex(/^[a-z][a-z0-9_]*$/),
  /** Imperative, under 60 characters. */
  title: z.string().min(1).max(60),
  /** One line shown on the Task: why it exists. */
  why: z.string().min(1).max(160),
  /** Two or three sentences on how to do it. */
  howTo: z.string().min(1).max(600),
  anchor: TaskAnchor,
  /** Days from the anchor. Negative is before it. */
  offsetDays: z.number().int().min(-365).max(365),
  /** If the computed date has already passed when the plan is built. */
  ifPastDue: z.enum(["due_today", "skip"]),
  adjustedBy: z.array(TaskAdjustment),
});
export type TaskTemplate = z.infer<typeof TaskTemplate>;
