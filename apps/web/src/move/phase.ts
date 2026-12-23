import type { Tone } from "../ui";

/** The Phase names from GLOSSARY.md, derived from the days left until Moving Day. */
export type Phase = "Planning" | "Packing" | "Moving week" | "Moving day" | "Settling in";

/** Every Phase, in the order a Move goes through them. */
export const PHASES: readonly Phase[] = [
  "Planning",
  "Packing",
  "Moving week",
  "Moving day",
  "Settling in",
];

/** Each Phase has its own colour, so the Renter can tell where they are at a glance. */
export const PHASE_TONES: Record<Phase, Tone> = {
  Planning: "sky",
  Packing: "violet",
  "Moving week": "sun",
  "Moving day": "coral",
  "Settling in": "accent",
};

/** More than four weeks out is Planning; the last week before Moving Day is Moving week. */
export function phaseFor(daysLeft: number): Phase {
  if (daysLeft < 0) return "Settling in";
  if (daysLeft === 0) return "Moving day";
  if (daysLeft <= 7) return "Moving week";
  if (daysLeft <= 28) return "Packing";
  return "Planning";
}
