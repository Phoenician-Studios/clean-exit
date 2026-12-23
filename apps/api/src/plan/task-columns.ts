import { task } from "../db/schema";

/** The columns that make up a PlanTask. */
export const planTaskColumns = {
  id: task.id,
  origin: task.origin,
  title: task.title,
  why: task.why,
  howTo: task.howTo,
  dueDate: task.dueDate,
  optional: task.optional,
  status: task.status,
  skipReason: task.skipReason,
  editedByRenter: task.editedByRenter,
};
