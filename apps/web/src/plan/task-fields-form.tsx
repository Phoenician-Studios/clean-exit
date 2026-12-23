import {
  TASK_NOTES_MAX_LENGTH,
  TASK_TITLE_MAX_LENGTH,
  type CustomTaskFields,
} from "@clean-exit/shared";
import { useState, type FormEvent, type ReactNode } from "react";
import { Button, TextArea, TextField } from "../ui";
import { checkTaskDraft, type TaskDraft, type TaskDraftErrors } from "./add-task";

export interface TaskFieldsFormProps {
  initial: TaskDraft;
  today: string;
  submitLabel: string;
  /** True while the save runs: the fields and button lock so it can't be sent twice. */
  busy: boolean;
  onSubmit: (fields: CustomTaskFields) => void;
  /** Extra buttons beside the submit button, such as Cancel. */
  extraActions?: ReactNode;
}

/** The title, date and notes of a Task the Renter writes, for adding one or editing it. */
export function TaskFieldsForm({
  initial,
  today,
  submitLabel,
  busy,
  onSubmit,
  extraActions,
}: TaskFieldsFormProps) {
  const [draft, setDraft] = useState(initial);
  const [errors, setErrors] = useState<TaskDraftErrors>({});
  const set = (field: keyof TaskDraft, value: string) => {
    setDraft((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };
  const errorFor = (field: keyof TaskDraft) => (errors[field] ? { error: errors[field] } : {});

  function submit(e: FormEvent) {
    e.preventDefault();
    const result = checkTaskDraft(draft, today);
    if (result.ok) onSubmit(result.fields);
    else setErrors(result.errors);
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <fieldset disabled={busy} className="space-y-4">
        <TextField
          label="Task"
          value={draft.title}
          maxLength={TASK_TITLE_MAX_LENGTH}
          {...errorFor("title")}
          onChange={(e) => set("title", e.target.value)}
        />
        <TextField
          label="Due date"
          type="date"
          min={today}
          value={draft.dueDate}
          {...errorFor("dueDate")}
          onChange={(e) => set("dueDate", e.target.value)}
        />
        <TextArea
          label="Notes (optional)"
          hint="Only you see these."
          value={draft.notes}
          maxLength={TASK_NOTES_MAX_LENGTH}
          {...errorFor("notes")}
          onChange={(e) => set("notes", e.target.value)}
        />
      </fieldset>
      <div className="flex flex-wrap justify-end gap-3">
        {extraActions}
        <Button type="submit" disabled={busy}>
          {busy ? "Saving..." : submitLabel}
        </Button>
      </div>
    </form>
  );
}
