import { z } from "zod";

/** The three letters a Renter can send: Notice, a utility shut-off and a forwarding address. */
export const LetterKind = z.enum(["notice", "utility_shutoff", "forwarding_address"]);
export type LetterKind = z.infer<typeof LetterKind>;

/** What a template can fill in. Each appears in a body as {{name}}. */
export const LetterField = z.enum([
  "letterDate",
  "renterName",
  "oldAddress",
  "newAddress",
  "moveOutDate",
  "landlordName",
  "providerName",
  "accountNumber",
]);
export type LetterField = z.infer<typeof LetterField>;

/**
 * A letter's wording, kept as data in the letter_template table so it can change without a
 * release. Each change adds a row with a higher version, and a sent letter records the version
 * it started from.
 */
export const LetterTemplate = z.object({
  kind: LetterKind,
  version: z.number().int().positive(),
  title: z.string().min(1),
  /** The subject line for "open in my mail app". */
  subject: z.string().min(1),
  body: z.string().min(1),
  /** Fields whose whole line is left out when there's no value, rather than shown as a prompt. */
  optionalFields: z.array(LetterField),
});
export type LetterTemplate = z.infer<typeof LetterTemplate>;
