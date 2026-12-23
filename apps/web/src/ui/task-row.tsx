import { useId, type ReactNode } from "react";
import { focusRing } from "./focus";

export interface TaskRowProps {
  title: string;
  /** Why the task matters, for example "Your lease requires 60 days' notice". Optional for a task the Renter wrote. */
  why?: string | undefined;
  /** The due date as the Renter should read it, for example "Due Fri, Mar 6". */
  due: string;
  done: boolean;
  onDoneChange: (done: boolean) => void;
  /** Extra controls under the why line, such as Skip and Snooze. */
  actions?: ReactNode;
  /** More about the task, shown under the controls, such as its how-to when opened. */
  details?: ReactNode;
  /** Locks the checkbox, for example while a change is saving. */
  disabled?: boolean;
}

/**
 * One task in a plan: a checkbox to mark it done, its title, its why line and
 * its due date. The why line and date are linked to the checkbox, so a screen
 * reader announces them with it.
 */
export function TaskRow({
  title,
  why,
  due,
  done,
  onDoneChange,
  actions,
  details,
  disabled,
}: TaskRowProps) {
  const id = useId();
  // The row is its own size container. Narrow (a phone), the due date sits under the title so
  // the controls get the full width; wider, it moves to the right-hand column.
  return (
    <div className="@container rounded-control border border-line bg-surface p-3">
      <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 @md:grid-cols-[auto_minmax(0,1fr)_auto]">
        <input
          id={id}
          type="checkbox"
          checked={done}
          disabled={disabled}
          onChange={(e) => onDoneChange(e.target.checked)}
          aria-describedby={why ? `${id}-why ${id}-due` : `${id}-due`}
          className={`col-start-1 row-start-1 mt-0.5 size-5 shrink-0 accent-accent ${focusRing}`}
        />
        <label
          htmlFor={id}
          className={`col-start-2 row-start-1 block font-medium ${done ? "line-through" : ""}`}
        >
          {title}
        </label>
        <p
          id={`${id}-due`}
          className="col-start-2 row-start-2 text-sm text-ink-muted @md:col-start-3 @md:row-start-1"
        >
          {due}
        </p>
        <div className="col-start-2 row-start-3 min-w-0 @md:row-start-2">
          {why && (
            <p id={`${id}-why`} className="mt-0.5 text-sm text-ink-muted">
              {why}
            </p>
          )}
          {actions && <div className="mt-2 flex flex-wrap gap-2">{actions}</div>}
          {details}
        </div>
      </div>
    </div>
  );
}
