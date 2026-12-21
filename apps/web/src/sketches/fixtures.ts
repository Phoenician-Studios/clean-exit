import { CORE_TASKS, generatePlan, LIBRARY_TASKS, type LeaseAnswer } from "@clean-exit/shared";
import { SAMPLE_LEASES } from "../lease-finder/sample-leases";
import { splitIntoSentences } from "../lease-finder/sentences";
import type { DepositCase, SketchTask } from "./model";

/**
 * Sample data for the screen sketches: one Renter in Austin, Texas, with pets,
 * moving out at the end of June. The plan comes from the real rules engine, so the
 * sketches show the Tasks and why lines a Renter would actually get.
 */

/** "Today" in the sketches, 26 days before Moving Day. */
export const SKETCH_TODAY = "2027-06-02";
export const MOVING_DAY = "2027-06-28";

/** Texas gives landlords 30 days after the keys go back. Replaced by CE-19's reviewed rules. */
export const DEPOSIT_RETURN_DAYS = 30;

export const SAMPLE_ANSWERS: LeaseAnswer[] = [
  { question: "lease_end", notStated: false, value: "2027-06-30" },
  { question: "notice_days", notStated: false, value: 60 },
  { question: "notice_method", notStated: false, value: "letter" },
  { question: "deposit", notStated: false, value: 120_000 },
  { question: "cleaning_rules", notStated: false, value: { rules: ["carpet_cleaning"] } },
  { question: "walkthrough", notStated: true, value: null },
];

const CORE_IDS = new Set<string>(CORE_TASKS.map((t) => t.id));

/** The plan as built in April, with what the Renter has done since. */
function samplePlan(): SketchTask[] {
  const specs = generatePlan({
    move: {
      state: "TX",
      movingDay: MOVING_DAY,
      facts: { has_pets: true, new_home_known: false },
    },
    answers: SAMPLE_ANSWERS,
    today: "2027-04-15",
  });
  const generated: SketchTask[] = specs.map((s) => ({
    id: s.templateId,
    title: s.title,
    why: s.why,
    dueDate: s.dueDate,
    optional: s.optional,
    // Library Tasks in a generated plan were added by a Rule from the move's facts.
    origin: CORE_IDS.has(s.templateId) ? "core" : "rule",
    // The notice went out on time. The pet rules check, due last week, is overdue.
    status: s.dueDate < "2027-05-26" ? "done" : "open",
  }));

  const packing = LIBRARY_TASKS.find((t) => t.id === "get_packing_supplies");
  const added: SketchTask[] = [
    {
      id: "custom_parking_fob",
      title: "Return the parking fob to the office",
      why: "You added this.",
      dueDate: "2027-06-28",
      optional: false,
      origin: "custom",
      status: "open",
    },
  ];
  if (packing) {
    added.push({
      id: packing.id,
      title: packing.title,
      why: packing.why,
      dueDate: "2027-06-07",
      optional: true,
      origin: "library",
      status: "open",
    });
  }
  return [...generated, ...added];
}

export const SAMPLE_PLAN: readonly SketchTask[] = samplePlan();

/** Library Tasks the Renter can still add, for the "Add from library" dialog. */
export const ADDABLE_LIBRARY_TASKS = LIBRARY_TASKS.filter(
  (t) => !("addedWhen" in t) && !SAMPLE_PLAN.some((p) => p.id === t.id),
).slice(0, 5);

/** The sample lease, split into sentences, for the Lease Finder preview. */
export const SAMPLE_LEASE_SENTENCES = splitIntoSentences([
  (SAMPLE_LEASES[0]?.paragraphs ?? []).join("\n\n"),
]);

/** The Deposit sketch is set after move-out: keys back on Moving Day, nothing returned yet. */
export const DEPOSIT_TODAY = "2027-07-10";
export const SAMPLE_DEPOSIT: DepositCase = {
  amountCents: 120_000,
  moveOut: MOVING_DAY,
  returnDays: DEPOSIT_RETURN_DAYS,
  receivedCents: null,
};
