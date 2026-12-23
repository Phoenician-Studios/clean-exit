import { z } from "zod";

/** Two-letter US state code, upper case. */
export const StateCode = z.string().regex(/^[A-Z]{2}$/);
export type StateCode = z.infer<typeof StateCode>;

/** How much notice a periodic lease needs, as the law counts it. */
export const NoticePeriod = z.object({
  unit: z.enum(["day", "month"]),
  amount: z.number().int().min(1).max(365),
});
export type NoticePeriod = z.infer<typeof NoticePeriod>;

/** What every State Fact records, whatever its value. */
const factFields = {
  state: StateCode,
  /** What the Renter reads: one or two plain sentences. */
  summary: z.string().min(1).max(400),
  /** The section the value comes from, as a lawyer would cite it. */
  citation: z.string().min(1),
  /** The official statute text, never a summary site. */
  statuteUrl: z.url({ protocol: /^https$/ }),
  /** When the cited text took effect, from its source and amendment lines. */
  effectiveDate: z.iso.date(),
  /** Starts at 1 and goes up whenever the value or summary changes. */
  version: z.number().int().min(1),
  /**
   * When someone last compared the value with the official statute text, or null while it
   * rests only on a secondary source.
   */
  checkedOn: z.iso.date().nullable(),
};

/**
 * One fact from a state's renter law. The key decides the shape of the value, so code
 * that reads a fact gets a typed value rather than a string to parse.
 */
export const StateFact = z.discriminatedUnion("key", [
  z.object({
    ...factFields,
    key: z.literal("deposit_return_days"),
    value: z.object({ days: z.number().int().min(1) }),
  }),
  z.object({
    ...factFields,
    key: z.literal("itemized_deductions"),
    value: z.object({
      required: z.boolean(),
      /** Days after move-out to send the list, or null when the law gives none. */
      dueWithinDays: z.number().int().min(1).nullable(),
    }),
  }),
  z.object({
    ...factFields,
    key: z.literal("forwarding_address"),
    value: z.object({
      /** True when the landlord owes nothing until the Renter gives an address. */
      requiredBeforeRefund: z.boolean(),
      inWriting: z.boolean(),
    }),
  }),
  z.object({
    ...factFields,
    key: z.literal("bad_faith_penalty"),
    value: z.object({
      flatAmountUsd: z.number().int().min(0),
      /** Multiple of the amount wrongly kept. */
      timesWithheld: z.number().int().min(0),
      attorneyFees: z.boolean(),
      /** Days after move-out after which bad faith is presumed, or null when it isn't. */
      presumedAfterDays: z.number().int().min(1).nullable(),
    }),
  }),
  z.object({
    ...factFields,
    key: z.literal("normal_wear_and_tear"),
    value: z.object({ deductible: z.boolean() }),
  }),
  z.object({
    ...factFields,
    key: z.literal("default_notice_period"),
    value: NoticePeriod,
  }),
  z.object({
    ...factFields,
    key: z.literal("deposit_as_last_month_rent"),
    value: z.object({
      allowed: z.boolean(),
      /** Multiple of the rent held back that the Renter can owe, or null for none. */
      penaltyTimesRent: z.number().int().min(0).nullable(),
    }),
  }),
]);
export type StateFact = z.infer<typeof StateFact>;

export const StateFactKey = z.enum(StateFact.options.map((o) => o.shape.key.value));
export type StateFactKey = StateFact["key"];

/** The value type for one key, e.g. FactValue<"deposit_return_days"> is { days: number }. */
export type FactValue<K extends StateFactKey> = Extract<StateFact, { key: K }>["value"];
