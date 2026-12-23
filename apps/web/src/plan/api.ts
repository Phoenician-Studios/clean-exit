import { PlanResponse, PlanTask, type TaskChange } from "@clean-exit/shared";
import { send } from "../api";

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
