import { z } from "zod";

/** Waiting for the landlord, money received, or settled and closed. */
export const DepositCaseStatus = z.enum(["waiting", "received", "closed"]);
export type DepositCaseStatus = z.infer<typeof DepositCaseStatus>;
