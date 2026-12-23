import { z } from "zod";
import { IsoDate } from "../plan/iso-date";
import { DepositCaseStatus } from "./deposit-case";

/** Where a Move's Deposit stands after move-out. Amounts are in cents. */
export const DepositSummary = z.object({
  /** What the landlord holds. Null when the lease doesn't say. */
  amountCents: z.number().int().nonnegative().nullable(),
  movedOutOn: IsoDate,
  /** The last day the landlord has, by the state's deadline, to return it or explain why not. */
  dueBy: IsoDate,
  receivedCents: z.number().int().nonnegative().nullable(),
  receivedOn: IsoDate.nullable(),
  status: DepositCaseStatus,
});
export type DepositSummary = z.infer<typeof DepositSummary>;

/** GET /moves/{id}/deposit. Null until the Renter has moved out and the Deposit is tracked. */
export const DepositResponse = z.object({ deposit: DepositSummary.nullable() });
export type DepositResponse = z.infer<typeof DepositResponse>;
