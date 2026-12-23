import type { LeaseAnswer } from "../lease/answers";
import { addDays } from "./dates";
import type { TaskAnchor, TaskTemplate } from "./task-template";

/** The dates a Move's Tasks count from. */
export type AnchorDates = Record<TaskAnchor, string>;

/**
 * The date behind each anchor. Lease end comes from the Lease Answer, and falls back to Moving
 * Day when the lease doesn't say or the question isn't answered. Move-out is Moving Day until
 * the Renter sets it.
 */
export function anchorDates(
  move: { movingDay: string; moveOut?: string | null | undefined },
  answers: readonly LeaseAnswer[],
): AnchorDates {
  const leaseEnd = answers.find((a) => a.question === "lease_end");
  return {
    moving_day: move.movingDay,
    lease_end: leaseEnd && !leaseEnd.notStated ? leaseEnd.value : move.movingDay,
    move_out: move.moveOut ?? move.movingDay,
  };
}

/** The date a template's Task falls on for this Move, or today if that has passed. */
export function suggestedDueDate(
  template: Pick<TaskTemplate, "anchor" | "offsetDays">,
  anchors: AnchorDates,
  today: string,
): string {
  const due = addDays(anchors[template.anchor], template.offsetDays);
  return due < today ? today : due;
}
