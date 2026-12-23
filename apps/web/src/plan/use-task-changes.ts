import { useCallback, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { PlanResponse, PlanTask, TaskChange } from "@clean-exit/shared";
import { changeTask, deleteTask } from "./api";
import { withChange } from "./model";
import { libraryQueryKey, planQueryKey } from "./query-keys";

/**
 * Saves a Renter's change to a Task. The change shows at once and stays on top of whatever
 * the cache holds until the save finishes, so a refetch landing mid-save can't flip it
 * back. Then the API's answer goes into the cache, or the old Task shows again if the save
 * failed. A Task that is saving is in `saving`, so its controls can be locked and a second
 * click can't race the first. Deleting works the same way, and the Task leaves the Plan once
 * the API confirms.
 */
export function useTaskChanges(moveId: string) {
  const queryClient = useQueryClient();
  const [pending, setPending] = useState<ReadonlyMap<string, PlanTask>>(new Map());
  const [failed, setFailed] = useState(false);

  /** Runs one save for a Task, showing `shown` until it finishes. */
  const run = useCallback(
    async (
      task: PlanTask,
      shown: PlanTask,
      request: () => Promise<(plan: PlanResponse) => PlanResponse>,
    ) => {
      const key = planQueryKey(moveId);
      setPending((current) => new Map(current).set(task.id, shown));
      setFailed(false);
      try {
        const update = await request();
        await queryClient.cancelQueries({ queryKey: key });
        queryClient.setQueryData<PlanResponse>(key, (plan) => plan && update(plan));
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

  const save = useCallback(
    (task: PlanTask, change: TaskChange) =>
      run(task, withChange(task, change), async () => {
        const saved = await changeTask(task.id, change);
        return (plan) => ({
          ...plan,
          tasks: plan.tasks.map((t) => (t.id === saved.id ? saved : t)),
        });
      }),
    [run],
  );

  const remove = useCallback(
    (task: PlanTask) =>
      run(task, task, async () => {
        await deleteTask(task.id);
        // A deleted Library Task can be added again.
        void queryClient.invalidateQueries({ queryKey: libraryQueryKey(moveId) });
        return (plan) => ({ ...plan, tasks: plan.tasks.filter((t) => t.id !== task.id) });
      }),
    [run, moveId, queryClient],
  );

  /** The Plan with every change that is still saving shown as if it had saved. */
  const withPending = useCallback(
    (plan: PlanResponse): PlanResponse =>
      pending.size === 0 ? plan : { ...plan, tasks: plan.tasks.map((t) => pending.get(t.id) ?? t) },
    [pending],
  );

  return {
    save,
    remove,
    saving: new Set(pending.keys()) as ReadonlySet<string>,
    withPending,
    failed,
    dismissFailure: () => setFailed(false),
  };
}
