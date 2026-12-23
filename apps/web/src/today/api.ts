import { DepositResponse } from "@clean-exit/shared";
import { send } from "../api";

export const depositQueryKey = (moveId: string) => ["deposit", moveId] as const;

export function fetchDeposit(moveId: string): Promise<DepositResponse> {
  return send(`/moves/${encodeURIComponent(moveId)}/deposit`, DepositResponse);
}
