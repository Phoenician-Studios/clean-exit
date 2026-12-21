import { useState, type ComponentType, type ReactNode } from "react";
import { DepositSketch } from "../sketches/deposit";
import { LeaseQuestionsSketch } from "../sketches/lease-questions";
import { OnboardingSketch } from "../sketches/onboarding";
import { PlanSketch } from "../sketches/plan";
import { SKETCH_STATES, type SketchState } from "../sketches/states";
import { TodaySketch } from "../sketches/today";
import { focusRing, type ThemeName } from "../ui";

export const SKETCHES: { name: string; component: ComponentType<{ state: SketchState }> }[] = [
  { name: "Onboarding", component: OnboardingSketch },
  { name: "Lease questions", component: LeaseQuestionsSketch },
  { name: "Today", component: TodaySketch },
  { name: "Plan", component: PlanSketch },
  { name: "Deposit", component: DepositSketch },
];

const STATE_LABELS: Record<SketchState, string> = {
  ready: "With data",
  empty: "Empty",
  loading: "Loading",
  offline: "Offline",
  error: "Error",
};

/**
 * The core screens (CE-15), sketched with the design system and sample data. Pick a
 * screen and a state to see its phone and desktop layouts side by side. The feature
 * tickets build the real screens from these.
 */
export function ScreenSketches() {
  const [screen, setScreen] = useState(SKETCHES[0]?.name ?? "");
  const [state, setState] = useState<SketchState>("ready");
  const [theme, setTheme] = useState<ThemeName>("light");
  const Sketch = SKETCHES.find((s) => s.name === screen)?.component;

  return (
    <div data-theme={theme}>
      <main className="min-h-screen bg-canvas p-4 text-ink sm:p-6">
        <h1 className="text-2xl font-semibold sm:text-3xl">Clean Exit screen sketches</h1>
        <p className="mt-2 max-w-3xl text-ink-muted">
          The core screens at phone and desktop widths, built from the shared components with sample
          data for a Renter in Austin moving out on June 28. Every state of every screen is here.
        </p>

        <div className="mt-4 flex flex-wrap gap-x-8 gap-y-2">
          <Choice
            legend="Screen"
            name="screen"
            options={SKETCHES.map((s) => [s.name, s.name])}
            value={screen}
            onChange={setScreen}
          />
          <Choice
            legend="State"
            name="state"
            options={SKETCH_STATES.map((s) => [s, STATE_LABELS[s]])}
            value={state}
            onChange={(v) => setState(v as SketchState)}
          />
          <Choice
            legend="Theme"
            name="theme"
            options={[
              ["light", "Light"],
              ["dark", "Dark"],
            ]}
            value={theme}
            onChange={(v) => setTheme(v as ThemeName)}
          />
        </div>

        {Sketch && (
          <div className="mt-6 flex flex-col gap-6 2xl:flex-row 2xl:items-start">
            <Frame label="Phone, 390 px" width="w-[390px] max-w-full">
              <Sketch key={`${screen}-${state}`} state={state} />
            </Frame>
            <Frame label="Desktop, 1024 px" width="w-[1024px]">
              <Sketch key={`${screen}-${state}`} state={state} />
            </Frame>
          </div>
        )}
      </main>
    </div>
  );
}

function Choice({
  legend,
  name,
  options,
  value,
  onChange,
}: {
  legend: string;
  name: string;
  options: [string, string][];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <fieldset>
      <legend className="mb-1 text-sm font-medium">{legend}</legend>
      <div className="flex flex-wrap gap-x-4">
        {options.map(([v, label]) => (
          <label key={v} className="flex min-h-11 items-center gap-2">
            <input
              type="radio"
              name={name}
              value={v}
              checked={value === v}
              onChange={() => onChange(v)}
              className={`size-5 accent-accent ${focusRing}`}
            />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** One device-width frame. Wider than the window, it scrolls sideways and can be focused to scroll. */
function Frame({ label, width, children }: { label: string; width: string; children: ReactNode }) {
  return (
    <section aria-label={label} className="min-w-0 max-w-full">
      <p className="mb-2 text-sm font-medium text-ink-muted">{label}</p>
      <div tabIndex={0} className={`max-w-full overflow-x-auto rounded-card ${focusRing}`}>
        <div className={`${width} rounded-card border border-line-strong bg-canvas`}>
          {children}
        </div>
      </div>
    </section>
  );
}
