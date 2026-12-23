import {
  LibraryResponse,
  PlanResponse,
  PlanTask,
  type AddTaskRequest,
  type TaskChange,
} from "@clean-exit/shared";
import { NO_CONTENT, send } from "../api";

const json = (method: string, body: unknown): RequestInit => ({
  method,
  headers: { "content-type": "application/json" },
  body: JSON.stringify(body),
});

export function fetchPlan(moveId: string): Promise<PlanResponse> {
  return send(`/moves/${encodeURIComponent(moveId)}/tasks`, PlanResponse);
}

export function changeTask(taskId: string, change: TaskChange): Promise<PlanTask> {
  return send(`/tasks/${encodeURIComponent(taskId)}`, PlanTask, json("PATCH", change));
}

export function deleteTask(taskId: string): Promise<void> {
  return send(`/tasks/${encodeURIComponent(taskId)}`, NO_CONTENT, { method: "DELETE" });
}

export function fetchLibrary(moveId: string): Promise<LibraryResponse> {
  return send(`/moves/${encodeURIComponent(moveId)}/library`, LibraryResponse);
}

export function addTask(moveId: string, request: AddTaskRequest): Promise<PlanTask> {
  return send(`/moves/${encodeURIComponent(moveId)}/tasks`, PlanTask, json("POST", request));
}
