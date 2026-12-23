import type { PlanResponse, PlanTask } from "@clean-exit/shared";
import { CircleAlert } from "lucide-react";
import { useId } from "react";
import { dueLabel } from "../plan/model";
import { useTaskChanges } from "../plan/use-task-changes";
import { Banner, Button, TaskRow } from "../ui";
import { todayTasks } from "./model";

/**
 * Overdue Tasks first, then the next three, each checked off right here. It shares the Plan's
 * cached data, so a Task checked off here is checked off on the Plan too.
 */
export function TodayTasks({ plan, today }: { plan: PlanResponse; today: string }) {
  const id = useId();
  const changes = useTaskChanges(plan.moveId);
  const { overdue, next } = todayTasks(changes.withPending(plan).tasks, today);

  const row = (task: PlanTask) => (
    <li key={task.id}>
      <TaskRow
        title={task.title}
        why={task.optional ? `Optional. ${task.why}` : task.why}
        due={dueLabel(task, today)}
        done={task.status === "done"}
        disabled={changes.saving.has(task.id)}
        onDoneChange={(done) => void changes.save(task, { action: done ? "complete" : "reopen" })}
      />
    </li>
  );

  return (
    <div className="space-y-6">
      <div aria-live="polite">
        {changes.failed && (
          <Banner
            tone="danger"
            action={
              <Button variant="quiet" onClick={changes.dismissFailure}>
                Dismiss
              </Button>
            }
          >
            We couldn't save that change. Check your connection and try again.
          </Banner>
        )}
      </div>
      {overdue.length > 0 && (
        <section aria-labelledby={`${id}-overdue`}>
          <h2
            id={`${id}-overdue`}
            className="mb-3 flex items-center gap-2 text-lg font-semibold text-danger"
          >
            <CircleAlert aria-hidden="true" className="size-5" />
            Overdue
          </h2>
          <ul className="space-y-3">{overdue.map(row)}</ul>
        </section>
      )}
      <section aria-labelledby={`${id}-next`}>
        <h2 id={`${id}-next`} className="mb-3 text-lg font-semibold">
          Next up
        </h2>
        {next.length === 0 ? (
          <p className="text-ink-muted">Nothing else is due before Moving Day. Nice work.</p>
        ) : (
          <ul className="space-y-3">{next.map(row)}</ul>
        )}
      </section>
    </div>
  );
}
