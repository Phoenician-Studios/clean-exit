import type { PlanTask, TaskChange } from "@clean-exit/shared";
import { useId, useState } from "react";
import { Button, TaskRow } from "../ui";
import { canDelete, canEdit } from "./add-task";
import { dueLabel, isOpen } from "./model";

export interface PlanTaskItemProps {
  task: PlanTask;
  today: string;
  /** True while a change to this Task is saving. */
  saving: boolean;
  onChange: (change: TaskChange) => void;
  onSkip: () => void;
  onSnooze: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

/** One Task in the Plan: check it off, open its how-to, skip it or snooze it. */
export function PlanTaskItem({
  task,
  today,
  saving,
  onChange,
  onSkip,
  onSnooze,
  onEdit,
  onDelete,
}: PlanTaskItemProps) {
  const [howToOpen, setHowToOpen] = useState(false);
  const howToId = useId();
  // A Task the Renter wrote has notes, which may be empty, instead of a how-to.
  const own = task.origin === "custom";
  const detailsLabel = own ? "Notes" : "How to";
  const hasDetails = task.howTo !== "";
  // Each button's name includes the Task, so a screen reader's list of buttons makes sense.
  const named = (action: string) => `${action}: ${task.title}`;

  return (
    <TaskRow
      title={task.title}
      why={task.optional ? `Optional. ${task.why}` : task.why || undefined}
      due={dueLabel(task, today)}
      done={task.status === "done"}
      disabled={saving}
      onDoneChange={(done) => onChange({ action: done ? "complete" : "reopen" })}
      actions={
        <>
          {hasDetails && (
            <Button
              variant="quiet"
              aria-expanded={howToOpen}
              aria-controls={howToId}
              aria-label={named(howToOpen ? `Hide ${detailsLabel.toLowerCase()}` : detailsLabel)}
              onClick={() => setHowToOpen((open) => !open)}
            >
              {howToOpen ? `Hide ${detailsLabel.toLowerCase()}` : detailsLabel}
            </Button>
          )}
          {isOpen(task) && (
            <>
              <Button variant="quiet" disabled={saving} aria-label={named("Skip")} onClick={onSkip}>
                Skip
              </Button>
              <Button
                variant="quiet"
                disabled={saving}
                aria-label={named("Snooze")}
                onClick={onSnooze}
              >
                Snooze
              </Button>
            </>
          )}
          {task.status === "dismissed" && (
            <Button
              variant="quiet"
              disabled={saving}
              aria-label={named("Undo skip")}
              onClick={() => onChange({ action: "reopen" })}
            >
              Undo skip
            </Button>
          )}
          {canEdit(task) && (
            <Button variant="quiet" disabled={saving} aria-label={named("Edit")} onClick={onEdit}>
              Edit
            </Button>
          )}
          {canDelete(task) && (
            <Button
              variant="quiet"
              disabled={saving}
              aria-label={named("Delete")}
              onClick={onDelete}
            >
              Delete
            </Button>
          )}
        </>
      }
      details={
        <>
          {task.status === "dismissed" && task.skipReason && (
            <p className="mt-2 text-sm text-ink-muted">Your reason: {task.skipReason}</p>
          )}
          {hasDetails && (
            <p
              id={howToId}
              hidden={!howToOpen}
              className="mt-2 text-sm whitespace-pre-line text-ink"
            >
              {task.howTo}
            </p>
          )}
        </>
      }
    />
  );
}
