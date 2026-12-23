import { z } from "zod";
import { LeaseQuestionKey, type LeaseAnswer, type LeaseAnswerValues } from "../lease/answers";
import { CORE_TASKS } from "./core-tasks";
import { addDays } from "./dates";
import { LIBRARY_TASKS } from "./library-tasks";
import { StateCode } from "../state-law";
import { noticeDaysBefore, stateRuleFor, type StateRule } from "./state-rules";
import { MoveFact, TaskAnchor, type TaskTemplate } from "./task-template";

/** What the plan needs to know about a Move. */
export const MoveInput = z.object({
  state: StateCode,
  movingDay: z.iso.date(),
  /** The day the keys go back. Defaults to Moving Day. */
  moveOut: z.iso.date().optional(),
  facts: z.partialRecord(MoveFact, z.boolean()),
});
export type MoveInput = z.infer<typeof MoveInput>;

/** Where a task's date comes from, so the Renter can see why it's due when it is. */
export const DateSource = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("default") }),
  z.object({ kind: z.literal("lease_answer"), key: LeaseQuestionKey }),
  z.object({ kind: z.literal("move_fact"), key: MoveFact }),
  z.object({ kind: z.literal("state_rule"), state: StateCode }),
]);
export type DateSource = z.infer<typeof DateSource>;

/** One task the plan says the Renter should have, before it is saved. */
export const TaskSpec = z.object({
  templateId: z.string().min(1),
  title: z.string().min(1).max(60),
  why: z.string().min(1).max(400),
  howTo: z.string().min(1).max(900),
  anchor: TaskAnchor,
  offsetDays: z.number().int(),
  dueDate: z.iso.date(),
  dateSource: DateSource,
  /** Shown, but the Renter can dismiss it without it counting as missed. */
  optional: z.boolean(),
});
export type TaskSpec = z.infer<typeof TaskSpec>;

export interface PlanInput {
  move: MoveInput;
  /** Saved Lease Answers. A question with no answer is treated as "not stated". */
  answers: readonly LeaseAnswer[];
  /** The Renter's local date, YYYY-MM-DD. */
  today: string;
  stateRules?: readonly StateRule[];
}

type Answer<K extends LeaseQuestionKey> =
  { stated: true; value: z.infer<(typeof LeaseAnswerValues)[K]> } | { stated: false };

interface Context {
  move: MoveInput;
  state: StateRule;
  answer<K extends LeaseQuestionKey>(key: K): Answer<K>;
  anchorDate(anchor: TaskAnchor): string;
}

type Rule = (spec: Draft, ctx: Context) => Draft;
type Draft = Omit<TaskSpec, "dueDate">;

/** Days earlier a notice is due when it has to go by certified mail. */
export const CERTIFIED_MAIL_DAYS = 3;

const METHOD_LABEL = { email: "email", letter: "letter", portal: "the online portal" } as const;

const CLEANING_LABEL = {
  professional_cleaning: "professional cleaning",
  carpet_cleaning: "carpet cleaning",
  repaint: "repainting",
  other: "the other work noted in your lease",
} as const;

/** Rules keyed by the template they adjust. A template with no rule keeps its defaults. */
const RULES: Record<string, Rule> = {
  send_notice(spec, ctx) {
    const next = { ...spec };
    const leaseEnd = ctx.answer("lease_end");
    if (!leaseEnd.stated) {
      next.anchor = "moving_day";
      next.why +=
        " Your lease end isn't set, so we counted back from Moving Day. Check the date with your landlord.";
    }

    const days = ctx.answer("notice_days");
    let noticeDays: number;
    if (days.stated) {
      noticeDays = days.value;
      next.dateSource = { kind: "lease_answer", key: "notice_days" };
    } else {
      noticeDays = noticeDaysBefore(ctx.anchorDate(next.anchor), ctx.state.defaultNotice);
      next.dateSource = { kind: "state_rule", state: ctx.state.state };
      next.why += ` Your lease doesn't say how much notice, so this uses ${ctx.state.defaultNoticeSource} (${noticeDays} days).`;
    }

    const method = ctx.answer("notice_method");
    let extraDays = 0;
    if (!method.stated) {
      next.howTo +=
        " Your lease doesn't say how to send it, so send a written letter and keep a copy.";
    } else if (method.value === "certified_mail") {
      extraDays = CERTIFIED_MAIL_DAYS;
      next.howTo += ` Your lease asks for certified mail, so this is due ${CERTIFIED_MAIL_DAYS} days early to allow for delivery. Keep the receipt.`;
    } else {
      next.howTo += ` Send it by ${METHOD_LABEL[method.value]}, as your lease asks.`;
    }

    next.offsetDays = -(noticeDays + extraDays);
    return next;
  },

  book_movers(spec, ctx) {
    if (!ctx.move.facts.distance_over_100_miles) return spec;
    return {
      ...spec,
      offsetDays: -30,
      dateSource: { kind: "move_fact", key: "distance_over_100_miles" },
      why: `${spec.why} Long-distance movers need more notice.`,
    };
  },

  set_up_utilities(spec, ctx) {
    if (ctx.move.facts.new_home_known) return spec;
    return {
      ...spec,
      howTo:
        "Schedule electricity, water, gas and internet to stop at your old home the day after you hand back the keys. Once you know your new home, set up service there for Moving Day.",
    };
  },

  clean_to_standard(spec, ctx) {
    const cleaning = ctx.answer("cleaning_rules");
    if (!cleaning.stated) {
      return {
        ...spec,
        howTo: `${spec.howTo} Your lease doesn't list specific rules, so do a standard clean and photograph every room as proof.`,
      };
    }
    const rules = cleaning.value.rules.map((r) => CLEANING_LABEL[r]);
    if (rules.length === 0) return spec;
    const note = cleaning.value.note ? ` Your note: ${cleaning.value.note}` : "";
    return { ...spec, howTo: `${spec.howTo} Your lease also asks for ${joinList(rules)}.${note}` };
  },

  walkthrough(spec, ctx) {
    const required = ctx.answer("walkthrough");
    if (!required.stated) {
      return {
        ...spec,
        title: "Ask your landlord for a walkthrough",
        why: "Your lease doesn't say whether one is required. Asking for one means problems come up while you can still fix them.",
      };
    }
    if (required.value) return spec;
    return {
      ...spec,
      optional: true,
      why: `${spec.why} Your lease doesn't require one, so this is optional.`,
    };
  },

  pet_check_new_home_rules(spec, ctx) {
    if (ctx.move.facts.new_home_known) return spec;
    return {
      ...spec,
      howTo:
        "When you apply for rentals, ask for the pet policy in writing: deposit, monthly fee, limits and any paperwork they need from your vet.",
    };
  },
};

function joinList(items: string[]): string {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`;
}

const CORE_IDS = new Set<string>(CORE_TASKS.map((t) => t.id));

function draftFrom(t: TaskTemplate): Draft {
  return {
    templateId: t.id,
    title: t.title,
    why: t.why,
    howTo: t.howTo,
    anchor: t.anchor,
    offsetDays: t.offsetDays,
    dateSource: { kind: "default" },
    // Library Tasks are optional, even when a Rule adds them.
    optional: !CORE_IDS.has(t.id),
  };
}

function buildContext(input: PlanInput): Context {
  const { move, answers } = input;
  const state = stateRuleFor(move.state, input.stateRules);
  const leaseEnd = answers.find((a) => a.question === "lease_end");
  const anchors: Record<TaskAnchor, string> = {
    moving_day: move.movingDay,
    lease_end: leaseEnd && !leaseEnd.notStated ? leaseEnd.value : move.movingDay,
    move_out: move.moveOut ?? move.movingDay,
  };
  return {
    move,
    state,
    anchorDate: (anchor) => anchors[anchor],
    answer(key) {
      const a = answers.find((x) => x.question === key);
      if (!a || a.notStated) return { stated: false };
      return { stated: true, value: a.value } as Answer<typeof key>;
    },
  };
}

/**
 * Builds the plan for a Move: every Core Task plus the Library Tasks whose move fact is
 * true, each adjusted by its Rule and dated from its anchor. A pure function: the same
 * input always gives the same plan.
 */
export function generatePlan(input: PlanInput): TaskSpec[] {
  const ctx = buildContext(input);
  const templates: TaskTemplate[] = [
    ...CORE_TASKS,
    ...LIBRARY_TASKS.filter((t) => "addedWhen" in t && input.move.facts[t.addedWhen]),
  ];

  const specs: TaskSpec[] = [];
  for (const template of templates) {
    const rule = RULES[template.id];
    const draft = rule ? rule(draftFrom(template), ctx) : draftFrom(template);
    let dueDate = addDays(ctx.anchorDate(draft.anchor), draft.offsetDays);
    if (dueDate < input.today) {
      if (template.ifPastDue === "skip") continue;
      dueDate = input.today;
    }
    specs.push({ ...draft, dueDate });
  }
  // Stable sort keeps template order for tasks due the same day.
  return specs.sort((a, b) => a.dueDate.localeCompare(b.dueDate));
}

/** A task already saved on a plan, as far as regeneration needs to know. */
export interface SavedTask {
  /** The template it came from, or null for a task the Renter wrote. */
  templateId: string | null;
  /** True once the Renter has edited, snoozed, completed or dismissed it. */
  touched: boolean;
}

export interface PlanChanges<T extends SavedTask> {
  add: TaskSpec[];
  update: { task: T; spec: TaskSpec }[];
  remove: T[];
}

const COMPARED_FIELDS = [
  "title",
  "why",
  "howTo",
  "anchor",
  "offsetDays",
  "dueDate",
  "optional",
] as const;

function sameDateSource(a: DateSource | undefined, b: DateSource): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

/**
 * Compares a saved plan with a freshly generated one. Tasks the Renter touched and
 * tasks they wrote are never updated or removed. Untouched tasks follow the new plan.
 * The caller applies the changes in one transaction.
 */
export function diffPlan<T extends SavedTask & Partial<Omit<TaskSpec, "templateId">>>(
  saved: readonly T[],
  generated: readonly TaskSpec[],
): PlanChanges<T> {
  const changes: PlanChanges<T> = { add: [], update: [], remove: [] };
  const byTemplate = new Map(saved.filter((t) => t.templateId).map((t) => [t.templateId, t]));

  for (const spec of generated) {
    const existing = byTemplate.get(spec.templateId);
    if (!existing) changes.add.push(spec);
    else if (
      !existing.touched &&
      (COMPARED_FIELDS.some((f) => existing[f] !== spec[f]) ||
        !sameDateSource(existing.dateSource, spec.dateSource))
    ) {
      changes.update.push({ task: existing, spec });
    }
  }

  const wanted = new Set(generated.map((s) => s.templateId));
  for (const task of saved) {
    if (task.templateId && !task.touched && !wanted.has(task.templateId)) changes.remove.push(task);
  }
  return changes;
}
