import { z } from "zod";
import { LeaseQuestionKey } from "./answers";

export const LeaseQuestionDefinition = z.object({
  key: LeaseQuestionKey,
  /** The question as the Renter sees it. */
  prompt: z.string().min(1),
  /** How the answer is entered. */
  answerType: z.enum(["date", "days", "choice", "amount", "checklist", "yes_no"]),
  /** Options for choice and checklist questions, in display order. */
  options: z.array(z.object({ value: z.string(), label: z.string() })).optional(),
  /** Where to look in the lease. */
  hint: z.string().min(1),
  /** Words the Lease Finder ranks sentences by. Lowercase. */
  finderKeywords: z.array(z.string().min(1)).min(2),
  /** What the plan does when the Renter marks the question "not stated". */
  whenNotStated: z.string().min(1),
  /** The plan rules that read this answer. A question no rule reads should not be asked. */
  usedBy: z.array(z.string().min(1)).min(1),
});
export type LeaseQuestionDefinition = z.infer<typeof LeaseQuestionDefinition>;

/**
 * The six Lease Questions, in the order they are asked (ADR 0001).
 * Content is reviewed by a person before release: change wording here, not in the UI.
 */
export const LEASE_QUESTIONS = [
  {
    key: "lease_end",
    prompt: "When does your lease end?",
    answerType: "date",
    hint: "Usually on the first page, in the section called Term or Lease Term.",
    finderKeywords: ["term", "commencement", "ending", "expire", "expiration", "terminate on"],
    whenNotStated:
      "Tasks that count back from the lease end are dated from Moving Day instead, and the Renter is asked to check the date with their landlord.",
    usedBy: ["send_notice", "lease_end_anchor"],
  },
  {
    key: "notice_days",
    prompt: "How many days' notice do you have to give before you leave?",
    answerType: "days",
    hint: "Look for a section called Notice to Vacate, Termination or Renewal.",
    finderKeywords: ["notice", "vacate", "days prior", "days before", "written notice", "renew"],
    whenNotStated:
      "The plan uses the state's default notice period from the state rules, and the notice task says so.",
    usedBy: ["send_notice"],
  },
  {
    key: "notice_method",
    prompt: "How does your lease say notice must be given?",
    answerType: "choice",
    options: [
      { value: "email", label: "Email" },
      { value: "letter", label: "Letter, hand delivered or mailed" },
      { value: "certified_mail", label: "Certified mail" },
      { value: "portal", label: "Through a tenant portal or app" },
    ],
    hint: "Usually in the same section as the notice period.",
    finderKeywords: ["written", "in writing", "certified", "delivered", "mail", "email", "portal"],
    whenNotStated:
      "The notice task recommends a written letter the Renter keeps a copy of, and adds no mailing days.",
    usedBy: ["send_notice"],
  },
  {
    key: "deposit",
    prompt: "How much is your deposit?",
    answerType: "amount",
    hint: "Look for Security Deposit. It may also be on your move-in receipt.",
    finderKeywords: ["security deposit", "deposit", "refundable", "held by landlord"],
    whenNotStated:
      "The deposit tracker still counts down to the return date, and asks for the amount when the Renter marks it received.",
    usedBy: ["deposit_tracker", "demand_letter"],
  },
  {
    key: "cleaning_rules",
    prompt: "Does your lease ask for any cleaning, carpet or paint work when you move out?",
    answerType: "checklist",
    options: [
      { value: "professional_cleaning", label: "Professional cleaning" },
      { value: "carpet_cleaning", label: "Carpet cleaning" },
      { value: "repaint", label: "Repainting or touching up walls" },
      { value: "other", label: "Something else (add a note)" },
    ],
    hint: "Look for Move-out, Cleaning, Surrender or Condition of Premises.",
    finderKeywords: ["clean", "carpet", "paint", "professional", "surrender", "condition"],
    whenNotStated:
      "The cleaning task asks for a standard clean, and suggests photos of every room as proof.",
    usedBy: ["clean_to_standard"],
  },
  {
    key: "walkthrough",
    prompt: "Does your lease require a move-out walkthrough with your landlord?",
    answerType: "yes_no",
    hint: "Look for Move-out Inspection or Walk-through.",
    finderKeywords: ["inspection", "walk-through", "walkthrough", "move-out", "inspect"],
    whenNotStated:
      "The plan adds a task to ask the landlord for a walkthrough, since it protects the deposit either way.",
    usedBy: ["walkthrough"],
  },
] as const satisfies readonly LeaseQuestionDefinition[];
