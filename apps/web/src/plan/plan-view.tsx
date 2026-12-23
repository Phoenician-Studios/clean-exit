import type { PlanResponse, PlanTask, TaskChange, TaskOrigin } from "@clean-exit/shared";
import { Check } from "lucide-react";
import { useId, useState } from "react";
import { PhaseBadge } from "../move/phase-badge";
import { Banner, Button, focusRing } from "../ui";
import { plural } from "../ui/format";
import { filterByOrigin, groupByWeek, progress, splitOverdue } from "./model";
import { PlanTaskItem } from "./plan-task";
import { DeleteDialog, EditDialog, SkipDialog, SnoozeDialog } from "./task-dialogs";
import { useRenterToday } from "./use-renter-today";

const ORIGIN_LABELS: Record<TaskOrigin, string> = {
  core: "Core",
  rule: "From your answers",
  library: "From the library",
  custom: "Your own",
};

export interface PlanViewProps {
  plan: PlanResponse;
  saving: ReadonlySet<string>;
  saveFailed: boolean;
  onDismissFailure: () => void;
  onChange: (task: PlanTask, change: TaskChange) => void;
  onDelete: (task: PlanTask) => void;
}

/** A loaded Plan: overdue Tasks first, then every Task grouped by week, with a filter. */
export function PlanView({
  plan,
  saving,
  saveFailed,
  onDismissFailure,
  onChange,
  onDelete,
}: PlanViewProps) {
  const [origins, setOrigins] = useState<ReadonlySet<TaskOrigin>>(new Set());
  const [skipping, setSkipping] = useState<PlanTask | null>(null);
  const [snoozing, setSnoozing] = useState<PlanTask | null>(null);
  const [editing, setEditing] = useState<PlanTask | null>(null);
  const [deleting, setDeleting] = useState<PlanTask | null>(null);
  const filterId = useId();
  const today = useRenterToday(plan.timeZone);

  const { done, total } = progress(plan.tasks);
  const { overdue, rest } = splitOverdue(filterByOrigin(plan.tasks, origins), today);
  const weeks = groupByWeek(rest, plan.movingDay);

  function toggleOrigin(origin: TaskOrigin) {
    setOrigins((current) => {
      const next = new Set(current);
      if (next.has(origin)) next.delete(origin);
      else next.add(origin);
      return next;
    });
  }

  const item = (task: PlanTask) => (
    <li key={task.id}>
      <PlanTaskItem
        task={task}
        today={today}
        saving={saving.has(task.id)}
        onChange={(change) => onChange(task, change)}
        onSkip={() => setSkipping(task)}
        onSnooze={() => setSnoozing(task)}
        onEdit={() => setEditing(task)}
        onDelete={() => setDeleting(task)}
      />
    </li>
  );

  return (
    <div className="space-y-6">
      <p className="text-ink-muted">
        {done} of {plural(total, "task")} done
      </p>

      <div aria-live="polite">
        {saveFailed && (
          <Banner
            tone="danger"
            action={
              <Button variant="quiet" onClick={onDismissFailure}>
                Dismiss
              </Button>
            }
          >
            We couldn't save that change. Check your connection and try again.
          </Banner>
        )}
      </div>

      <div role="group" aria-labelledby={filterId}>
        <p id={filterId} className="mb-2 text-sm font-medium">
          Show
        </p>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(ORIGIN_LABELS) as TaskOrigin[]).map((origin) => {
            const on = origins.has(origin);
            return (
              <button
                key={origin}
                type="button"
                aria-pressed={on}
                onClick={() => toggleOrigin(origin)}
                className={`inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 text-sm ${focusRing} ${
                  on
                    ? "border-accent bg-accent-soft font-medium text-ink"
                    : "border-line-strong bg-surface text-ink"
                }`}
              >
                {on && <Check aria-hidden="true" className="size-4" />}
                {ORIGIN_LABELS[origin]}
              </button>
            );
          })}
        </div>
      </div>

      {overdue.length > 0 && (
        <section aria-labelledby={`${filterId}-overdue`} className="space-y-3">
          <h2 id={`${filterId}-overdue`} className="text-lg font-semibold">
            Overdue
          </h2>
          <Banner tone="warning">
            {plural(overdue.length, "task")} {overdue.length === 1 ? "is" : "are"} past due. Do
            {overdue.length === 1 ? " it" : " them"} first, or snooze to a date that works.
          </Banner>
          <ul className="space-y-3">{overdue.map(item)}</ul>
        </section>
      )}

      {overdue.length === 0 && weeks.length === 0 ? (
        <p className="text-ink-muted">No tasks match. Turn a filter off to see more.</p>
      ) : (
        weeks.map((week) => (
          <section key={week.label} aria-label={week.label} className="space-y-3">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <h2 className="text-lg font-semibold">{week.label}</h2>
              <PhaseBadge phase={week.phase} />
            </div>
            <ul className="space-y-3">{week.tasks.map(item)}</ul>
          </section>
        ))
      )}

      <SkipDialog
        task={skipping}
        onCancel={() => setSkipping(null)}
        onSkip={(reason) => {
          if (skipping) onChange(skipping, { action: "skip", reason });
          setSkipping(null);
        }}
      />
      <SnoozeDialog
        task={snoozing}
        today={today}
        onCancel={() => setSnoozing(null)}
        onSnooze={(until) => {
          if (snoozing) onChange(snoozing, { action: "snooze", until });
          setSnoozing(null);
        }}
      />
      <EditDialog
        task={editing}
        today={today}
        onCancel={() => setEditing(null)}
        onSave={(fields) => {
          if (editing) onChange(editing, { action: "edit", ...fields });
          setEditing(null);
        }}
      />
      <DeleteDialog
        task={deleting}
        onCancel={() => setDeleting(null)}
        onDelete={() => {
          if (deleting) onDelete(deleting);
          setDeleting(null);
        }}
      />
    </div>
  );
}
