import type { LeaseQuestionDefinition } from "@clean-exit/shared";
import { useId } from "react";
import { Checkbox, Radio, TextField } from "../ui";
import type { Draft } from "./draft";

export interface QuestionFieldProps {
  question: LeaseQuestionDefinition;
  draft: Draft;
  error: string | undefined;
  onChange: (draft: Draft) => void;
}

const YES_NO = [
  { value: "yes", label: "Yes" },
  { value: "no", label: "No" },
];

/**
 * One Lease Question: its prompt as the group's legend, the hint, the field that fits its
 * answer type, and "My lease doesn't say", which sets the answer to not stated.
 */
export function QuestionField({ question, draft, error, onChange }: QuestionFieldProps) {
  const id = useId();
  const set = (change: Partial<Draft>) => onChange({ ...draft, ...change });
  const off = draft.notStated;

  return (
    <fieldset
      aria-describedby={`${id}-hint${error ? ` ${id}-error` : ""}`}
      className="space-y-3 rounded-card border border-line bg-surface p-4"
    >
      <legend className="float-left w-full text-lg font-semibold">{question.prompt}</legend>
      <p id={`${id}-hint`} className="clear-both text-sm text-ink-muted">
        {question.hint}
      </p>

      <AnswerInput question={question} draft={draft} disabled={off} set={set} />

      <Checkbox
        label="My lease doesn't say"
        checked={draft.notStated}
        onChange={(e) => set({ notStated: e.target.checked })}
      />
      {error && (
        <p id={`${id}-error`} className="text-sm text-danger">
          {error}
        </p>
      )}
    </fieldset>
  );
}

function AnswerInput({
  question,
  draft,
  disabled,
  set,
}: {
  question: LeaseQuestionDefinition;
  draft: Draft;
  disabled: boolean;
  set: (change: Partial<Draft>) => void;
}) {
  const name = useId();
  switch (question.answerType) {
    case "date":
      return (
        <TextField
          label="Date"
          type="date"
          value={draft.text}
          disabled={disabled}
          onChange={(e) => set({ text: e.target.value })}
        />
      );
    case "days":
      return (
        <TextField
          label="Number of days"
          inputMode="numeric"
          value={draft.text}
          disabled={disabled}
          onChange={(e) => set({ text: e.target.value })}
          className="max-w-48"
        />
      );
    case "amount":
      return (
        <TextField
          label="Amount in dollars"
          inputMode="decimal"
          value={draft.text}
          disabled={disabled}
          onChange={(e) => set({ text: e.target.value })}
          className="max-w-48"
        />
      );
    case "choice":
    case "yes_no": {
      const options = question.answerType === "yes_no" ? YES_NO : (question.options ?? []);
      return (
        <div>
          {options.map((option) => (
            <Radio
              key={option.value}
              name={name}
              label={option.label}
              value={option.value}
              checked={draft.choice === option.value}
              disabled={disabled}
              onChange={() => set({ choice: option.value })}
            />
          ))}
        </div>
      );
    }
    case "checklist": {
      const toggle = (value: string, on: boolean) =>
        set({
          none: false,
          checks: on ? [...draft.checks, value] : draft.checks.filter((c) => c !== value),
        });
      return (
        <div>
          {(question.options ?? []).map((option) => (
            <Checkbox
              key={option.value}
              label={option.label}
              checked={draft.checks.includes(option.value)}
              disabled={disabled}
              onChange={(e) => toggle(option.value, e.target.checked)}
            />
          ))}
          <Checkbox
            label="None of these"
            checked={draft.none}
            disabled={disabled}
            onChange={(e) => set({ none: e.target.checked, checks: [] })}
          />
          {draft.checks.includes("other") && (
            <TextField
              label="What else does it ask for?"
              value={draft.note}
              maxLength={500}
              disabled={disabled}
              onChange={(e) => set({ note: e.target.value })}
            />
          )}
        </div>
      );
    }
  }
}
