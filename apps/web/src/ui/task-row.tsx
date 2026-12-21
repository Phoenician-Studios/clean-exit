import { useId, type ReactNode } from "react";
import { focusRing } from "./focus";

export interface TaskRowProps {
  title: string;
  /** Why the task matters, for example "Your lease requires 60 days' notice". */
  why: string;
  /** The due date as the Renter should read it, for example "Due Fri, Mar 6". */
  due: string;
  done: boolean;
  onDoneChange: (done: boolean) => void;
  /** Extra controls under the why line, such as Skip and Snooze. */
  actions?: ReactNode;
}

/**
 * One task in a plan: a checkbox to mark it done, its title, its why line and
 * its due date. The why line and date are linked to the checkbox, so a screen
 * reader announces them with it.
 */
export function TaskRow({ title, why, due, done, onDoneChange, actions }: TaskRowProps) {
  const id = useId();
  return (
    <div className="flex items-start gap-3 rounded-control border border-line bg-surface p-3">
      <input
        id={id}
        type="checkbox"
        checked={done}
        onChange={(e) => onDoneChange(e.target.checked)}
        aria-describedby={`${id}-why ${id}-due`}
        className={`mt-0.5 size-5 shrink-0 accent-accent ${focusRing}`}
      />
      <div className="min-w-0 flex-1">
        <label htmlFor={id} className={`block font-medium ${done ? "line-through" : ""}`}>
          {title}
        </label>
        <p id={`${id}-why`} className="mt-0.5 text-sm text-ink-muted">
          {why}
        </p>
        {actions && <div className="mt-2 flex flex-wrap gap-2">{actions}</div>}
      </div>
      <p id={`${id}-due`} className="shrink-0 text-sm text-ink-muted">
        {due}
      </p>
    </div>
  );
}
