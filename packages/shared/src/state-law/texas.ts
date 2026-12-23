import type { StateFact } from "./fact";

const CHAPTER_91 = "https://statutes.capitol.texas.gov/Docs/PR/htm/PR.91.htm";
const CHAPTER_92 = "https://statutes.capitol.texas.gov/Docs/PR/htm/PR.92.htm";

/** Chapter 92 was compared with the Legislature's own copy of the code on this date. */
const CHECKED_CHAPTER_92 = "2026-12-23";

/**
 * Texas renter law, from Property Code chapter 92 subchapter C (deposits) and section
 * 91.001 (notice for periodic tenancies). Each date is the effective date in the section's
 * source and amendment lines. Questions the text leaves open are on CE-59, not guessed here.
 */
export const TEXAS_FACTS = [
  {
    state: "TX",
    key: "deposit_return_days",
    value: { days: 30 },
    summary: "Your landlord must return your deposit on or before the 30th day after you move out.",
    citation: "Tex. Prop. Code § 92.103(a)",
    statuteUrl: `${CHAPTER_92}#92.103`,
    effectiveDate: "1996-01-01",
    version: 1,
    checkedOn: CHECKED_CHAPTER_92,
  },
  {
    state: "TX",
    key: "itemized_deductions",
    value: { required: true, dueWithinDays: 30 },
    summary:
      "If your landlord keeps any of your deposit, they must send a written, itemized list of what they took, within the same 30 days. They don't have to if you moved out owing rent and agree on how much.",
    citation: "Tex. Prop. Code §§ 92.104, 92.109(d)",
    statuteUrl: `${CHAPTER_92}#92.104`,
    effectiveDate: "1984-01-01",
    version: 1,
    checkedOn: CHECKED_CHAPTER_92,
  },
  {
    state: "TX",
    key: "forwarding_address",
    value: { requiredBeforeRefund: true, inWriting: true },
    summary:
      "Your landlord doesn't have to return your deposit or send the list of deductions until you give them your forwarding address in writing. Not giving one doesn't mean you lose the deposit.",
    citation: "Tex. Prop. Code § 92.107",
    statuteUrl: `${CHAPTER_92}#92.107`,
    effectiveDate: "1984-01-01",
    version: 1,
    checkedOn: CHECKED_CHAPTER_92,
  },
  {
    state: "TX",
    key: "bad_faith_penalty",
    value: { flatAmountUsd: 100, timesWithheld: 3, attorneyFees: true, presumedAfterDays: 30 },
    summary:
      "A landlord who keeps a deposit in bad faith owes $100 plus three times the amount wrongly kept, and your attorney's fees. Missing the 30-day deadline counts as bad faith unless they can show otherwise.",
    citation: "Tex. Prop. Code § 92.109",
    statuteUrl: `${CHAPTER_92}#92.109`,
    effectiveDate: "1984-01-01",
    version: 1,
    checkedOn: CHECKED_CHAPTER_92,
  },
  {
    state: "TX",
    key: "normal_wear_and_tear",
    value: { deductible: false },
    summary:
      "Your landlord can't keep any of your deposit for normal wear and tear: the wear that comes from living in a home as intended. Damage from carelessness, accidents or abuse doesn't count.",
    citation: "Tex. Prop. Code §§ 92.001(4), 92.104(a)",
    statuteUrl: `${CHAPTER_92}#92.104`,
    effectiveDate: "1993-09-01",
    version: 1,
    checkedOn: CHECKED_CHAPTER_92,
  },
  {
    state: "TX",
    key: "default_notice_period",
    value: { unit: "month", amount: 1 },
    summary:
      "If you rent month to month and your lease doesn't say how much notice to give, the tenancy ends one month after you give notice, or on the day you name if that's later.",
    citation: "Tex. Prop. Code § 91.001(b)",
    statuteUrl: `${CHAPTER_91}#91.001`,
    effectiveDate: "1985-08-26",
    version: 1,
    // Read from secondary copies only; the official site isn't reachable from our build yet.
    checkedOn: null,
  },
  {
    state: "TX",
    key: "deposit_as_last_month_rent",
    value: { allowed: false, penaltyTimesRent: 3 },
    summary:
      "You can't skip your last month's rent and tell your landlord to keep the deposit instead. If you do, you can owe three times the rent you held back, plus their attorney's fees.",
    citation: "Tex. Prop. Code § 92.108",
    statuteUrl: `${CHAPTER_92}#92.108`,
    effectiveDate: "1984-01-01",
    version: 1,
    checkedOn: CHECKED_CHAPTER_92,
  },
] as const satisfies readonly StateFact[];
