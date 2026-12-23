import {
  daysBetween,
  type CustomTaskFields,
  type DateSource,
  type LibraryTaskTemplate,
} from "@clean-exit/shared";
import type { task } from "../db/schema";

type TaskInsert = typeof task.$inferInsert;

/**
 * The columns a Custom Task's fields set, when it's added and when it's edited. It counts from
 * Moving Day like most Tasks, but is marked as edited, so a plan update never moves the date
 * the Renter chose. Its notes go where other Tasks keep their how-to; it has no why line.
 */
export function customTaskColumns(fields: CustomTaskFields, movingDay: string) {
  return {
    title: fields.title,
    why: "",
    howTo: fields.notes ?? "",
    anchor: "moving_day",
    offsetDays: daysBetween(movingDay, fields.dueDate),
    dueDate: fields.dueDate,
    editedByRenter: true,
  } satisfies Partial<TaskInsert>;
}

/**
 * A new Task row for a Library Task the Renter added, on the date they picked. If they moved
 * it from the suggested date, it's marked as edited so a plan update leaves that date alone.
 */
export function libraryTaskRow(
  template: LibraryTaskTemplate,
  ids: { id: string; moveId: string },
  dates: { dueDate: string; suggestedDate: string },
): TaskInsert {
  const dateSource: DateSource = { kind: "default" };
  return {
    ...ids,
    templateId: template.id,
    origin: "library",
    title: template.title,
    why: template.why,
    howTo: template.howTo,
    anchor: template.anchor,
    offsetDays: template.offsetDays,
    dueDate: dates.dueDate,
    dateSource,
    optional: true,
    editedByRenter: dates.dueDate !== dates.suggestedDate,
  };
}
