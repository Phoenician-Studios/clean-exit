import type { PlanTask, TaskChange } from "@clean-exit/shared";
import { useId, useState } from "react";
import { Button, TaskRow } from "../ui";
import { dueLabel, isOpen } from "./model";

export interface PlanTaskItemProps {
  task: PlanTask;
  today: string;
  /** True while a change to this Task is saving. */
  saving: boolean;
  onChange: (change: TaskChange) => void;
  onSkip: () => void;
  onSnooze: () => void;
}

/** One Task in the Plan: check it off, open its how-to, skip it or snooze it. */
export function PlanTaskItem({
  task,
  today,
  saving,
  onChange,
  onSkip,
  onSnooze,
}: PlanTaskItemProps) {
  const [howToOpen, setHowToOpen] = useState(false);
  const howToId = useId();
  // Each button's name includes the Task, so a screen reader's list of buttons makes sense.
  const named = (action: string) => `${action}: ${task.title}`;

  return (
    <TaskRow
      title={task.title}
      why={task.optional ? `Optional. ${task.why}` : task.why}
      due={dueLabel(task, today)}
      done={task.status === "done"}
      disabled={saving}
      onDoneChange={(done) => onChange({ action: done ? "complete" : "reopen" })}
      actions={
        <>
          <Button
            variant="quiet"
            aria-expanded={howToOpen}
            aria-controls={howToId}
            aria-label={named(howToOpen ? "Hide how to" : "How to")}
            onClick={() => setHowToOpen((open) => !open)}
          >
            {howToOpen ? "Hide how to" : "How to"}
          </Button>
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
        </>
      }
      details={
        <>
          {task.status === "dismissed" && task.skipReason && (
            <p className="mt-2 text-sm text-ink-muted">Your reason: {task.skipReason}</p>
          )}
          <p id={howToId} hidden={!howToOpen} className="mt-2 text-sm text-ink">
            {task.howTo}
          </p>
        </>
      }
    />
  );
}
