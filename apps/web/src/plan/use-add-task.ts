import { useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import type { AddTaskRequest, LibraryResponse, PlanTask } from "@clean-exit/shared";
import { ApiRequestError } from "../api";
import { addTask } from "./api";
import { libraryQueryKey, planQueryKey } from "./query-keys";

/**
 * Adds Tasks to a Move's Plan. Each Library Task and the Renter's own Task save separately;
 * `saving` holds what is in flight (a template id, or "custom"), so that button locks and a
 * second press can't add it twice. A Library Task the API says is already in the Plan is
 * marked as such rather than reported as a failure.
 */
export function useAddTask(moveId: string) {
  const queryClient = useQueryClient();
  const [saving, setSaving] = useState<ReadonlySet<string>>(new Set());
  // The same set, read synchronously, so two presses before a render still add once.
  const inFlight = useRef(new Set<string>());
  const [failed, setFailed] = useState<string | null>(null);

  const markInPlan = (templateId: string) =>
    queryClient.setQueryData<LibraryResponse>(
      libraryQueryKey(moveId),
      (library) =>
        library && {
          ...library,
          tasks: library.tasks.map((t) =>
            t.templateId === templateId ? { ...t, inPlan: true } : t,
          ),
        },
    );

  async function add(request: AddTaskRequest): Promise<PlanTask | null> {
    const key = request.kind === "library" ? request.templateId : "custom";
    if (inFlight.current.has(key)) return null;
    inFlight.current.add(key);
    setSaving((current) => new Set(current).add(key));
    setFailed(null);
    try {
      const added = await addTask(moveId, request);
      if (request.kind === "library") markInPlan(request.templateId);
      void queryClient.invalidateQueries({ queryKey: planQueryKey(moveId) });
      return added;
    } catch (err) {
      if (request.kind === "library" && err instanceof ApiRequestError && err.status === 409) {
        markInPlan(request.templateId);
      } else {
        setFailed(key);
      }
      return null;
    } finally {
      inFlight.current.delete(key);
      setSaving((current) => {
        const next = new Set(current);
        next.delete(key);
        return next;
      });
    }
  }

  return { add, saving, failed };
}
