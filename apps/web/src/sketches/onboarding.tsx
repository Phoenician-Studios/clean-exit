import { useId, useState } from "react";
import { Button, Checkbox, focusRing, TextField, TONE_CLASSES, type Tone } from "../ui";
import { MOVING_DAY } from "./fixtures";
import { Screen } from "./screen";
import { ErrorState, OfflineBanner, type SketchState } from "./states";

const STEPS = ["Old home", "Moving Day", "New home"] as const;
const STEP_TONES: readonly Tone[] = ["sky", "violet", "coral"];

interface Answers {
  street: string;
  city: string;
  state: string;
  movingDay: string;
  pets: boolean;
  newHome: string;
}

const BLANK: Answers = {
  street: "",
  city: "",
  state: "TX",
  movingDay: "",
  pets: false,
  newHome: "",
};
const SAMPLE: Answers = {
  street: "1800 Maple Court, Unit 214",
  city: "Austin",
  state: "TX",
  movingDay: MOVING_DAY,
  pets: true,
  newHome: "",
};

/** Set up my move: three short steps, then the lease questions or "Skip for now". */
export function OnboardingSketch({ state }: { state: SketchState }) {
  // Saving and its failure happen on the last step, so those states start there.
  const [step, setStep] = useState(state === "loading" || state === "error" ? 2 : 0);
  const [answers, setAnswers] = useState<Answers>(state === "empty" ? BLANK : SAMPLE);
  const id = useId();
  const saving = state === "loading";
  const set = (change: Partial<Answers>) => setAnswers((a) => ({ ...a, ...change }));
  const last = step === STEPS.length - 1;

  return (
    <Screen title="Set up your move" intro="Three quick questions. It takes under a minute.">
      <ol className="flex gap-2 text-sm" aria-label="Steps">
        {STEPS.map((name, i) => (
          <li
            key={name}
            aria-current={i === step ? "step" : undefined}
            className={`flex-1 ${i <= step ? "font-medium" : "text-ink-muted"}`}
          >
            <span
              aria-hidden="true"
              className={`mb-2 block h-1 rounded-full ${i <= step ? TONE_CLASSES[STEP_TONES[i] ?? "accent"].fill : "bg-line"}`}
            />
            <span className="sr-only">Step {i + 1}: </span>
            {name}
            {i < step && <span className="sr-only"> (done)</span>}
          </li>
        ))}
      </ol>

      {state === "offline" && (
        <OfflineBanner>We'll save your move as soon as you're back online.</OfflineBanner>
      )}
      {state === "error" && (
        <ErrorState>We couldn't save your move. Your answers are still here.</ErrorState>
      )}

      <form
        className="max-w-xl space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (!last) setStep(step + 1);
        }}
      >
        {step === 0 && (
          <>
            <TextField
              label="Street address"
              autoComplete="street-address"
              value={answers.street}
              onChange={(e) => set({ street: e.target.value })}
            />
            <TextField
              label="City"
              autoComplete="address-level2"
              value={answers.city}
              onChange={(e) => set({ city: e.target.value })}
            />
            <div>
              <label htmlFor={`${id}-state`} className="block text-sm font-medium">
                State
              </label>
              <p id={`${id}-state-hint`} className="mt-1 text-sm text-ink-muted">
                Your plan follows this state's rules on notice and deposits.
              </p>
              <select
                id={`${id}-state`}
                aria-describedby={`${id}-state-hint`}
                value={answers.state}
                onChange={(e) => set({ state: e.target.value })}
                className={`mt-1 block min-h-11 w-full rounded-control border border-line-strong bg-surface px-3 text-ink ${focusRing}`}
              >
                <option value="TX">Texas</option>
                <option value="other">Another state</option>
              </select>
            </div>
          </>
        )}
        {step === 1 && (
          <>
            <TextField
              label="Moving Day"
              type="date"
              hint="The day your things leave your old home."
              value={answers.movingDay}
              onChange={(e) => set({ movingDay: e.target.value })}
            />
            <Checkbox
              label="I'm moving with pets"
              checked={answers.pets}
              onChange={(e) => set({ pets: e.target.checked })}
            />
          </>
        )}
        {step === 2 && (
          <TextField
            label="New home address (optional)"
            hint="Leave it blank if you're still looking. You can add it later."
            autoComplete="street-address"
            value={answers.newHome}
            onChange={(e) => set({ newHome: e.target.value })}
          />
        )}

        <div className="flex flex-wrap gap-3 pt-2">
          {step > 0 && (
            <Button variant="secondary" onClick={() => setStep(step - 1)}>
              Back
            </Button>
          )}
          {last ? (
            <>
              <Button disabled={saving}>{saving ? "Saving..." : "Answer lease questions"}</Button>
              <Button variant="quiet" disabled={saving}>
                Skip for now
              </Button>
            </>
          ) : (
            <Button type="submit">Continue</Button>
          )}
        </div>
        {saving && last && (
          <p role="status" className="sr-only">
            Saving your move
          </p>
        )}
      </form>
    </Screen>
  );
}
