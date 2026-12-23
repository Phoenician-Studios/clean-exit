import { MovesResponse, PlanResponse, PlanTask, type TaskChange } from "@clean-exit/shared";
import { ApiRequestError, send } from "../api";

export function fetchMoves(): Promise<MovesResponse> {
  return send("/moves", MovesResponse);
}

export function fetchPlan(moveId: string): Promise<PlanResponse> {
  return send(`/moves/${encodeURIComponent(moveId)}/tasks`, PlanResponse);
}

export function changeTask(taskId: string, change: TaskChange): Promise<PlanTask> {
  return send(`/tasks/${encodeURIComponent(taskId)}`, PlanTask, {
    method: "PATCH",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(change),
  });
}

/** Local development only: signs in as the seeded Renter (POST /test/sign-in). */
export async function signInAsTestRenter(): Promise<void> {
  const res = await fetch("/api/v1/test/sign-in", { method: "POST", credentials: "same-origin" });
  if (!res.ok) throw new ApiRequestError(res.status, undefined);
}
