import { z } from "zod";
import { IsoDate } from "../plan/iso-date";
import { LetterKind, LetterTemplate } from "./template";

/** The longest letter body the API keeps. */
export const LETTER_BODY_MAX_LENGTH = 5000;

/** What the Move tells us for filling letters in. Anything unknown is null. */
export const LetterDetails = z.object({
  renterName: z.string().nullable(),
  oldAddress: z.string().nullable(),
  newAddress: z.string().nullable(),
  /** The day the Renter hands back the keys: the move-out date if set, else Moving Day. */
  moveOutDate: IsoDate,
  /** The Renter's IANA time zone, which says what today's date on a letter is. */
  timeZone: z.string(),
});
export type LetterDetails = z.infer<typeof LetterDetails>;

/** A letter the Renter marked as sent, with what they sent. It's what they wrote: never log it. */
export const SentLetter = z.object({
  id: z.string(),
  kind: LetterKind,
  body: z.string(),
  sentOn: IsoDate,
});
export type SentLetter = z.infer<typeof SentLetter>;

/** GET /moves/{id}/letters: the current templates, the details to fill them with, and what's sent. */
export const LettersResponse = z.object({
  templates: z.array(LetterTemplate),
  details: LetterDetails,
  /** Newest first. */
  sent: z.array(SentLetter),
});
export type LettersResponse = z.infer<typeof LettersResponse>;

/**
 * POST /moves/{id}/letters: the letter as sent, on a day that isn't in the future, and the
 * version of the template the Renter started from.
 */
export const MarkLetterSentRequest = z.object({
  kind: LetterKind,
  templateVersion: LetterTemplate.shape.version,
  body: z.string().trim().min(1).max(LETTER_BODY_MAX_LENGTH),
  sentOn: IsoDate,
});
export type MarkLetterSentRequest = z.infer<typeof MarkLetterSentRequest>;

/** The saved letter, and the Task it checked off, if one was still open. */
export const MarkLetterSentResponse = z.object({
  letter: SentLetter,
  completedTaskId: z.string().nullable(),
});
export type MarkLetterSentResponse = z.infer<typeof MarkLetterSentResponse>;
