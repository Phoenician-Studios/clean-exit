import { LeaseAnswersResponse, type LeaseAnswer } from "@clean-exit/shared";
import { send } from "../api";

export const leaseQueryKey = (moveId: string) => ["lease", moveId] as const;

export function fetchLeaseAnswers(moveId: string): Promise<LeaseAnswersResponse> {
  return send(`/moves/${encodeURIComponent(moveId)}/lease`, LeaseAnswersResponse);
}

export function saveLeaseAnswers(
  moveId: string,
  answers: readonly LeaseAnswer[],
): Promise<LeaseAnswersResponse> {
  return send(`/moves/${encodeURIComponent(moveId)}/lease`, LeaseAnswersResponse, {
    method: "PUT",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ answers }),
  });
}
