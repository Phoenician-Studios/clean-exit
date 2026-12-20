import { z } from "zod";

/** Two-letter US state code, upper case. */
export const StateCode = z.string().regex(/^[A-Z]{2}$/);
export type StateCode = z.infer<typeof StateCode>;

/** The facts about one state that plan Rules read. */
export const StateRule = z.object({
  state: StateCode,
  /** Days of notice the plan assumes when the lease doesn't say. */
  defaultNoticeDays: z.number().int().min(0).max(365),
  /** Where the default comes from, shown to the Renter in the task's why. */
  defaultNoticeSource: z.string().min(1),
});
export type StateRule = z.infer<typeof StateRule>;

/**
 * Placeholder state rules until the launch state research (CE-19) replaces them with
 * reviewed values and statute links.
 */
export const STATE_RULES = [
  {
    state: "TX",
    defaultNoticeDays: 30,
    defaultNoticeSource: "Texas law's one-month notice for month-to-month leases",
  },
] as const satisfies readonly StateRule[];

/** Used for a state with no rule yet, so the plan can still be built. */
export const FALLBACK_STATE_RULE: StateRule = {
  state: "ZZ",
  defaultNoticeDays: 30,
  defaultNoticeSource: "a common 30-day default, since your lease doesn't say",
};

export function stateRuleFor(state: string, rules: readonly StateRule[] = STATE_RULES): StateRule {
  return rules.find((r) => r.state === state) ?? FALLBACK_STATE_RULE;
}
