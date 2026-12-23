import { TONE_CLASSES } from "../ui";
import { PHASE_TONES, PHASES, type Phase } from "./phase";

/** A Phase's name on a tint of its colour, with a dot of the full colour. */
export function PhaseBadge({ phase }: { phase: Phase }) {
  const tone = TONE_CLASSES[PHASE_TONES[phase]];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-sm font-medium ${tone.soft}`}
    >
      <span aria-hidden="true" className={`size-2 rounded-full ${tone.fill}`} />
      {phase}
    </span>
  );
}

/**
 * How far through the Move the Renter is: one bar per Phase, filled up to the
 * current one. The bars are drawn in the text colour, so they work on any tone.
 * A screen reader hears the step in words instead.
 */
export function PhaseTrack({ phase }: { phase: Phase }) {
  const step = PHASES.indexOf(phase);
  return (
    <div>
      <p className="text-sm font-medium">
        Phase {step + 1} of {PHASES.length}: {phase}
      </p>
      <div aria-hidden="true" className="mt-2 flex gap-1.5">
        {PHASES.map((p, i) => (
          <span
            key={p}
            className={`h-1.5 flex-1 rounded-full bg-current ${i <= step ? "" : "opacity-30"}`}
          />
        ))}
      </div>
    </div>
  );
}
