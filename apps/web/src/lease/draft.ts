import {
  LeaseAnswer,
  type LeaseQuestionDefinition,
  type LeaseQuestionKey,
  type SavedLeaseAnswer,
} from "@clean-exit/shared";
import { centsToDollarsText, parseDollars } from "../ui/format";

/**
 * What the Renter has entered for one Lease Question, before it becomes an answer. Every
 * field is kept as typed, so switching "not stated" on and off doesn't lose anything.
 */
export interface Draft {
  notStated: boolean;
  /** Date, days or amount, as typed. */
  text: string;
  /** The picked option for choice questions, or "yes" / "no". Empty when none is picked. */
  choice: string;
  /** Ticked options for the checklist question. */
  checks: string[];
  /** True when the Renter ticked "None of these" on the checklist question. */
  none: boolean;
  note: string;
}

export type Question = Pick<LeaseQuestionDefinition, "key" | "answerType">;

export const EMPTY_DRAFT: Draft = {
  notStated: false,
  text: "",
  choice: "",
  checks: [],
  none: false,
  note: "",
};

/** The draft that shows a saved answer, or an empty one when the question has none. */
export function draftFrom(saved: SavedLeaseAnswer | undefined): Draft {
  if (!saved) return EMPTY_DRAFT;
  if (saved.notStated) return { ...EMPTY_DRAFT, notStated: true };
  switch (saved.question) {
    case "lease_end":
      return { ...EMPTY_DRAFT, text: saved.value };
    case "notice_days":
      return { ...EMPTY_DRAFT, text: String(saved.value) };
    case "deposit":
      return { ...EMPTY_DRAFT, text: centsToDollarsText(saved.value) };
    case "notice_method":
      return { ...EMPTY_DRAFT, choice: saved.value };
    case "walkthrough":
      return { ...EMPTY_DRAFT, choice: saved.value ? "yes" : "no" };
    case "cleaning_rules":
      return {
        ...EMPTY_DRAFT,
        checks: [...saved.value.rules],
        none: saved.value.rules.length === 0,
        note: saved.value.note ?? "",
      };
  }
}

/**
 * What each question shows: the Renter's unsaved edit if they've made one, otherwise their
 * saved answer. Deriving it this way means fresher saved answers, from another tab or
 * device, show up in every question the Renter hasn't touched.
 */
export function currentDrafts(
  questions: readonly Question[],
  saved: readonly SavedLeaseAnswer[],
  edits: Readonly<Partial<Record<LeaseQuestionKey, Draft>>>,
): Record<LeaseQuestionKey, Draft> {
  const byKey = new Map(saved.map((a) => [a.question, a]));
  return Object.fromEntries(
    questions.map((q) => [q.key, edits[q.key] ?? draftFrom(byKey.get(q.key))]),
  ) as Record<LeaseQuestionKey, Draft>;
}

export type DraftResult =
  | { kind: "answer"; answer: LeaseAnswer }
  /** Nothing entered on a question with no saved answer: it stays unanswered. */
  | { kind: "blank" }
  | { kind: "invalid"; message: string };

const INVALID_MESSAGES: Record<LeaseQuestionDefinition["answerType"], string> = {
  date: "Enter a date, like 05/31/2027.",
  days: "Enter a whole number of days, from 0 to 365.",
  amount: "Enter an amount in dollars, like 1,250.",
  choice: "Pick one.",
  yes_no: "Pick yes or no.",
  checklist: "Tick what your lease asks for, or None of these.",
};

/** The value a draft stands for, before the shared schema checks it. Undefined when blank. */
function rawValue(question: Question, draft: Draft): unknown {
  switch (question.answerType) {
    case "date":
      return draft.text.trim() || undefined;
    case "days": {
      const text = draft.text.trim();
      return text === "" ? undefined : /^\d+$/.test(text) ? Number(text) : text;
    }
    case "amount": {
      const text = draft.text.trim();
      return text === "" ? undefined : (parseDollars(text) ?? text);
    }
    case "choice":
      return draft.choice || undefined;
    case "yes_no":
      return draft.choice === "" ? undefined : draft.choice === "yes";
    case "checklist": {
      if (!draft.none && draft.checks.length === 0) return undefined;
      const rules = draft.none ? [] : draft.checks;
      const note = draft.note.trim();
      return note && rules.includes("other") ? { rules, note } : { rules };
    }
  }
}

/** Shown when a Renter empties a question that already has a saved answer. */
export const CLEARED_MESSAGE = "Enter an answer, or tick My lease doesn't say.";

/**
 * Turns a draft into the answer to save, checked with the same shared schema the API uses,
 * so the screen and the API can't disagree about what's valid. A saved answer can be changed
 * but not emptied: saving would quietly keep the old value, so emptying one is invalid.
 */
export function toAnswer(question: Question, draft: Draft, answered = false): DraftResult {
  if (draft.notStated) {
    return {
      kind: "answer",
      answer: { question: question.key, notStated: true, value: null } as LeaseAnswer,
    };
  }
  const value = rawValue(question, draft);
  if (value === undefined) {
    return answered ? { kind: "invalid", message: CLEARED_MESSAGE } : { kind: "blank" };
  }
  const parsed = LeaseAnswer.safeParse({ question: question.key, notStated: false, value });
  return parsed.success
    ? { kind: "answer", answer: parsed.data }
    : { kind: "invalid", message: INVALID_MESSAGES[question.answerType] };
}

/**
 * Checks every draft at once, for saving the whole page. Returns the answers to save, or
 * the error for each question that isn't valid.
 */
export function collectAnswers(
  questions: readonly Question[],
  drafts: Readonly<Record<LeaseQuestionKey, Draft>>,
  answered: ReadonlySet<LeaseQuestionKey>,
):
  | { ok: true; answers: LeaseAnswer[] }
  | { ok: false; errors: Partial<Record<LeaseQuestionKey, string>> } {
  const answers: LeaseAnswer[] = [];
  const errors: Partial<Record<LeaseQuestionKey, string>> = {};
  for (const question of questions) {
    const result = toAnswer(question, drafts[question.key], answered.has(question.key));
    if (result.kind === "answer") answers.push(result.answer);
    if (result.kind === "invalid") errors[question.key] = result.message;
  }
  return Object.keys(errors).length > 0 ? { ok: false, errors } : { ok: true, answers };
}
