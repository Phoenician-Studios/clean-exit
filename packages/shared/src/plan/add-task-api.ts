import { z } from "zod";
import { IsoDate } from "./iso-date";
import { LibraryCategory } from "./library-tasks";

/** Longest title and notes for a Task the Renter writes. Titles match the library's limit. */
export const TASK_TITLE_MAX_LENGTH = 60;
export const TASK_NOTES_MAX_LENGTH = 600;

/** What the Renter writes for their own Task. Notes are optional and what they wrote: never log them. */
export const CustomTaskFields = z.object({
  title: z.string().trim().min(1).max(TASK_TITLE_MAX_LENGTH),
  dueDate: IsoDate,
  notes: z.string().trim().max(TASK_NOTES_MAX_LENGTH).optional(),
});
export type CustomTaskFields = z.infer<typeof CustomTaskFields>;

/**
 * POST /moves/{id}/tasks: add a Library Task on the date the Renter picked, or a Task of their
 * own. Either way the date is today or later.
 */
export const AddTaskRequest = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("library"), templateId: z.string().min(1), dueDate: IsoDate }),
  CustomTaskFields.extend({ kind: z.literal("custom") }),
]);
export type AddTaskRequest = z.infer<typeof AddTaskRequest>;

/** A Library Task the Renter can add, dated for their Move. */
export const LibraryOffer = z.object({
  templateId: z.string(),
  category: LibraryCategory,
  title: z.string(),
  why: z.string(),
  howTo: z.string(),
  suggestedDate: IsoDate,
  /** Already in the Plan, whatever its status, so it can't be added twice. */
  inPlan: z.boolean(),
});
export type LibraryOffer = z.infer<typeof LibraryOffer>;

/** GET /moves/{id}/library: every Library Task, grouped by category in the order shown. */
export const LibraryResponse = z.object({
  /** The Renter's IANA time zone, which says what "today" is for the dates. */
  timeZone: z.string(),
  tasks: z.array(LibraryOffer),
});
export type LibraryResponse = z.infer<typeof LibraryResponse>;
