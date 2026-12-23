import { z } from "zod";

/** A dismissed Task stays on the Plan but no longer counts as missed. */
export const TaskStatus = z.enum(["open", "done", "snoozed", "dismissed"]);
export type TaskStatus = z.infer<typeof TaskStatus>;

/** Where a Task came from: a Core Task, a Rule, the Library, or the Renter (a Custom Task). */
export const TaskOrigin = z.enum(["core", "rule", "library", "custom"]);
export type TaskOrigin = z.infer<typeof TaskOrigin>;
