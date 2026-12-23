import { useCallback, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { PlanResponse, PlanTask, TaskChange } from "@clean-exit/shared";
import { changeTask } from "./api";
import { withChange } from "./model";

export const planQueryKey = (moveId: string) => ["plan", moveId] as const;

/**
 * Saves a Renter's change to a Task. The change shows at once and stays on top of whatever
 * the cache holds until the save finishes, so a refetch landing mid-save can't flip it
 * back. Then the API's answer goes into the cache, or the old Task shows again if the save
 * failed. A Task that is saving is in `saving`, so its controls can be locked and a second
 * click can't race the first.
 */
export function useTaskChanges(moveId: string) {
  const queryClient = useQueryClient();
  const [pending, setPending] = useState<ReadonlyMap<string, PlanTask>>(new Map());
  const [failed, setFailed] = useState(false);

  const save = useCallback(
    async (task: PlanTask, change: TaskChange) => {
      const key = planQueryKey(moveId);
      setPending((current) => new Map(current).set(task.id, withChange(task, change)));
      setFailed(false);
      try {
        const saved = await changeTask(task.id, change);
        await queryClient.cancelQueries({ queryKey: key });
        queryClient.setQueryData<PlanResponse>(
          key,
          (plan) =>
            plan && { ...plan, tasks: plan.tasks.map((t) => (t.id === saved.id ? saved : t)) },
        );
      } catch {
        setFailed(true);
      } finally {
        setPending((current) => {
          const next = new Map(current);
          next.delete(task.id);
          return next;
        });
      }
    },
    [moveId, queryClient],
  );

  /** The Plan with every change that is still saving shown as if it had saved. */
  const withPending = useCallback(
    (plan: PlanResponse): PlanResponse =>
      pending.size === 0 ? plan : { ...plan, tasks: plan.tasks.map((t) => pending.get(t.id) ?? t) },
    [pending],
  );

  return {
    save,
    saving: new Set(pending.keys()) as ReadonlySet<string>,
    withPending,
    failed,
    dismissFailure: () => setFailed(false),
  };
}
