import type { LeaseAnswer, LeaseQuestionKey } from "@clean-exit/shared";

/** What a stored lease_answer row holds, in the shape the comparison needs. */
export interface StoredAnswer {
  question: LeaseQuestionKey;
  notStated: boolean;
  value: unknown;
}

/** JSON with object keys sorted, so two equal answers always compare equal. */
function canonical(value: unknown): string {
  return JSON.stringify(value, (_key, v: unknown) =>
    v && typeof v === "object" && !Array.isArray(v)
      ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => a.localeCompare(b)))
      : v,
  );
}

/**
 * The incoming answers that differ from what is stored, including questions answered for
 * the first time. Saving an answer exactly as it was changes nothing, so it records no
 * change to the lease terms.
 */
export function changedAnswers(
  stored: readonly StoredAnswer[],
  incoming: readonly LeaseAnswer[],
): LeaseAnswer[] {
  const byQuestion = new Map(stored.map((row) => [row.question, row]));
  return incoming.filter((answer) => {
    const before = byQuestion.get(answer.question);
    if (!before) return true;
    if (before.notStated !== answer.notStated) return true;
    return !answer.notStated && canonical(before.value) !== canonical(answer.value);
  });
}
