import { z } from "zod";
import { LeaseAnswer } from "./answers";

/** A Lease Answer as stored, with when the Renter last gave or changed it (ISO 8601, UTC). */
export const SavedLeaseAnswer = z.intersection(LeaseAnswer, z.object({ answeredAt: z.string() }));
export type SavedLeaseAnswer = z.infer<typeof SavedLeaseAnswer>;

/** GET and PUT /moves/{id}/lease: the Move's saved Lease Answers, one per question answered. */
export const LeaseAnswersResponse = z.object({ answers: z.array(SavedLeaseAnswer) });
export type LeaseAnswersResponse = z.infer<typeof LeaseAnswersResponse>;

/**
 * PUT /moves/{id}/lease: answers to save, at most one per question. Questions left out keep
 * what they had, so the screen can save one question at a time or all six together.
 */
export const SaveLeaseAnswersRequest = z.object({
  answers: z
    .array(LeaseAnswer)
    .min(1)
    .refine((answers) => new Set(answers.map((a) => a.question)).size === answers.length, {
      message: "Each question can be answered once",
    }),
});
export type SaveLeaseAnswersRequest = z.infer<typeof SaveLeaseAnswersRequest>;
