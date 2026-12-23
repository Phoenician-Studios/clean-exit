import { z } from "zod";
import { NoticePeriod, StateCode, TEXAS_FACTS, type FactValue } from "../state-law";
import { addMonths, daysBetween } from "./dates";

/** The facts about one state that plan Rules read. */
export const StateRule = z.object({
  state: StateCode,
  /** The notice the plan assumes when the lease doesn't say. */
  defaultNotice: NoticePeriod,
  /** Where the default comes from, shown to the Renter in the task's why. */
  defaultNoticeSource: z.string().min(1),
});
export type StateRule = z.infer<typeof StateRule>;

const TEXAS_NOTICE: FactValue<"default_notice_period"> = TEXAS_FACTS.find(
  (f) => f.key === "default_notice_period",
)!.value;

export const STATE_RULES: readonly StateRule[] = [
  {
    state: "TX",
    defaultNotice: TEXAS_NOTICE,
    defaultNoticeSource: "Texas law's one-month notice for month-to-month leases",
  },
];

/** Used for a state with no rule yet, so the plan can still be built. */
export const FALLBACK_STATE_RULE: StateRule = {
  state: "ZZ",
  defaultNotice: { unit: "day", amount: 30 },
  defaultNoticeSource: "a common 30-day default, since your lease doesn't say",
};

export function stateRuleFor(state: string, rules: readonly StateRule[] = STATE_RULES): StateRule {
  return rules.find((r) => r.state === state) ?? FALLBACK_STATE_RULE;
}

/**
 * How many days before endDate notice has to go out. A month counts as a calendar month,
 * so it is 28 to 31 days depending on when the tenancy ends.
 */
export function noticeDaysBefore(endDate: string, period: NoticePeriod): number {
  if (period.unit === "day") return period.amount;
  return daysBetween(addMonths(endDate, -period.amount), endDate);
}
