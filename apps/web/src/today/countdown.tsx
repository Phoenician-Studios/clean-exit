import { daysBetween } from "@clean-exit/shared";
import { phaseFor, PHASE_TONES } from "../move/phase";
import { PhaseTrack } from "../move/phase-badge";
import { TONE_CLASSES } from "../ui";
import { formatDate } from "../ui/format";
import { countdownLabel } from "./model";

/** How long is left until Moving Day, on the colour of the current Phase. */
export function Countdown({ movingDay, today }: { movingDay: string; today: string }) {
  const daysLeft = daysBetween(today, movingDay);
  const phase = phaseFor(daysLeft);
  return (
    <div className={`space-y-4 rounded-card p-6 ${TONE_CLASSES[PHASE_TONES[phase]].solid}`}>
      <div>
        <p className="text-3xl font-semibold @3xl:text-4xl">{countdownLabel(daysLeft)}</p>
        <p className="mt-1">
          Moving Day {daysLeft < 0 ? "was" : "is"} {formatDate(movingDay)}.
        </p>
      </div>
      <PhaseTrack phase={phase} />
    </div>
  );
}
