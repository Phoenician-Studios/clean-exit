import { z } from "zod";

/**
 * The six Lease Questions, by the key stored in lease_answer.question.
 * Plan rules refer to answers by these keys.
 */
export const LeaseQuestionKey = z.enum([
  "lease_end",
  "notice_days",
  "notice_method",
  "deposit",
  "cleaning_rules",
  "walkthrough",
]);
export type LeaseQuestionKey = z.infer<typeof LeaseQuestionKey>;

export const NoticeMethod = z.enum(["email", "letter", "certified_mail", "portal"]);
export type NoticeMethod = z.infer<typeof NoticeMethod>;

export const CleaningRule = z.enum([
  "professional_cleaning",
  "carpet_cleaning",
  "repaint",
  "other",
]);
export type CleaningRule = z.infer<typeof CleaningRule>;

/** The value each question takes when the Renter answers it. */
export const LeaseAnswerValues = {
  /** Calendar date, YYYY-MM-DD. */
  lease_end: z.iso.date(),
  /** Days of Notice the lease requires before the lease end. */
  notice_days: z.number().int().min(0).max(365),
  notice_method: NoticeMethod,
  /** Deposit amount in integer cents. */
  deposit: z.number().int().min(0),
  cleaning_rules: z.object({
    rules: z.array(CleaningRule),
    note: z.string().max(500).optional(),
  }),
  walkthrough: z.boolean(),
} satisfies Record<LeaseQuestionKey, z.ZodType>;

function answer<K extends LeaseQuestionKey>(key: K) {
  return z.union([
    z.object({
      question: z.literal(key),
      notStated: z.literal(false),
      value: LeaseAnswerValues[key],
    }),
    z.object({ question: z.literal(key), notStated: z.literal(true), value: z.null() }),
  ]);
}

/**
 * One saved Lease Answer. Every question can be marked "not stated", in which case
 * value is null and the plan uses that question's fallback.
 */
export const LeaseAnswer = z.union([
  answer("lease_end"),
  answer("notice_days"),
  answer("notice_method"),
  answer("deposit"),
  answer("cleaning_rules"),
  answer("walkthrough"),
]);
export type LeaseAnswer = z.infer<typeof LeaseAnswer>;
