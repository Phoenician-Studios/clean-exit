import { SKIP_REASON_MAX_LENGTH, type CustomTaskFields, type PlanTask } from "@clean-exit/shared";
import { useState, type FormEvent } from "react";
import { Button, Dialog, TextField } from "../ui";
import { draftFromTask } from "./add-task";
import { suggestedSnoozeDate } from "./model";
import { TaskFieldsForm } from "./task-fields-form";

/** Asks whether to skip a Task, with an optional reason. */
export function SkipDialog({
  task,
  onCancel,
  onSkip,
}: {
  task: PlanTask | null;
  onCancel: () => void;
  onSkip: (reason: string) => void;
}) {
  return (
    <Dialog
      open={task !== null}
      onClose={onCancel}
      title={task ? `Skip "${task.title}"?` : "Skip task"}
    >
      {/* Keyed by task, so each opening starts with an empty reason. */}
      {task && <SkipForm key={task.id} onCancel={onCancel} onSkip={onSkip} />}
    </Dialog>
  );
}

function SkipForm({
  onCancel,
  onSkip,
}: {
  onCancel: () => void;
  onSkip: (reason: string) => void;
}) {
  const [reason, setReason] = useState("");

  function submit(e: FormEvent) {
    e.preventDefault();
    onSkip(reason);
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <p>It stays in your plan, marked as skipped, and you can undo it any time.</p>
      <TextField
        label="Reason (optional)"
        hint="Only you see this."
        value={reason}
        maxLength={SKIP_REASON_MAX_LENGTH}
        onChange={(e) => setReason(e.target.value)}
      />
      <FormButtons submitLabel="Skip task" onCancel={onCancel} />
    </form>
  );
}

/** Asks for the new date of a Task the Renter is putting off. */
export function SnoozeDialog({
  task,
  today,
  onCancel,
  onSnooze,
}: {
  task: PlanTask | null;
  today: string;
  onCancel: () => void;
  onSnooze: (until: string) => void;
}) {
  return (
    <Dialog
      open={task !== null}
      onClose={onCancel}
      title={task ? `Snooze "${task.title}"` : "Snooze task"}
    >
      {/* Keyed by task, so each opening starts from that Task's suggested date. */}
      {task && (
        <SnoozeForm
          key={task.id}
          initial={suggestedSnoozeDate(task.dueDate, today)}
          today={today}
          onCancel={onCancel}
          onSnooze={onSnooze}
        />
      )}
    </Dialog>
  );
}

function SnoozeForm({
  initial,
  today,
  onCancel,
  onSnooze,
}: {
  initial: string;
  today: string;
  onCancel: () => void;
  onSnooze: (until: string) => void;
}) {
  const [until, setUntil] = useState(initial);
  const [error, setError] = useState<string | undefined>();

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!until || until < today) {
      setError("Pick today or a later date.");
      return;
    }
    onSnooze(until);
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-3">
      <p>Only this task moves. The rest of your plan stays as it is.</p>
      <TextField
        label="New due date"
        type="date"
        min={today}
        value={until}
        {...(error ? { error } : {})}
        onChange={(e) => {
          setUntil(e.target.value);
          setError(undefined);
        }}
      />
      <FormButtons submitLabel="Snooze" onCancel={onCancel} />
    </form>
  );
}

function FormButtons({ submitLabel, onCancel }: { submitLabel: string; onCancel: () => void }) {
  return (
    <div className="mt-6 flex flex-wrap justify-end gap-3">
      <Button variant="secondary" onClick={onCancel}>
        Cancel
      </Button>
      <Button type="submit">{submitLabel}</Button>
    </div>
  );
}

/** Edits a Task the Renter wrote: its title, date and notes. */
export function EditDialog({
  task,
  today,
  onCancel,
  onSave,
}: {
  task: PlanTask | null;
  today: string;
  onCancel: () => void;
  onSave: (fields: CustomTaskFields) => void;
}) {
  return (
    <Dialog open={task !== null} onClose={onCancel} title="Edit task">
      {/* Keyed by task, so each opening starts from that Task as saved. */}
      {task && (
        <TaskFieldsForm
          key={task.id}
          initial={draftFromTask(task)}
          today={today}
          submitLabel="Save task"
          busy={false}
          onSubmit={onSave}
          extraActions={
            <Button variant="secondary" onClick={onCancel}>
              Cancel
            </Button>
          }
        />
      )}
    </Dialog>
  );
}

/** Asks before deleting a Task the Renter added. */
export function DeleteDialog({
  task,
  onCancel,
  onDelete,
}: {
  task: PlanTask | null;
  onCancel: () => void;
  onDelete: () => void;
}) {
  return (
    <Dialog
      open={task !== null}
      onClose={onCancel}
      title={task ? `Delete "${task.title}"?` : "Delete task"}
      actions={
        <>
          <Button variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
          <Button variant="danger" onClick={onDelete}>
            Delete task
          </Button>
        </>
      }
    >
      <p>It leaves your plan for good. To keep it but stop counting it, skip it instead.</p>
    </Dialog>
  );
}
