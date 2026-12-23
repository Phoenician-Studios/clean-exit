import { describe, expect, it } from "vitest";
import type { LeaseAnswer } from "../lease/answers";
import { CORE_TASKS } from "./core-tasks";
import { addDays } from "./dates";
import {
  CERTIFIED_MAIL_DAYS,
  diffPlan,
  generatePlan,
  TaskSpec,
  type MoveInput,
  type PlanInput,
  type SavedTask,
} from "./generate";
import type { NoticePeriod } from "../state-law";

const TODAY = "2027-01-04";
const DAYS_30: NoticePeriod = { unit: "day", amount: 30 };
// Texas notice is one calendar month: from May 30 to the early() lease end of June 30.
const EXPECTED_TX_NOTICE_DAYS = 31;

/** The seeded Texas Renter: moving in 30 days, lease ends the same day, 60 days' notice. */
const SEEDED: PlanInput = {
  today: TODAY,
  move: {
    state: "TX",
    movingDay: addDays(TODAY, 30),
    facts: {
      has_pets: false,
      state_change: false,
      distance_over_100_miles: false,
      new_home_known: true,
    },
  },
  answers: [
    { question: "lease_end", notStated: false, value: addDays(TODAY, 30) },
    { question: "notice_days", notStated: false, value: 60 },
    { question: "notice_method", notStated: false, value: "letter" },
    { question: "deposit", notStated: false, value: 150_000 },
    { question: "cleaning_rules", notStated: false, value: { rules: [] } },
    { question: "walkthrough", notStated: false, value: true },
  ],
};

/** A Renter with plenty of time, so no date is pulled forward to today. */
function early(overrides: { move?: Partial<MoveInput>; answers?: LeaseAnswer[] } = {}): PlanInput {
  const base: PlanInput = {
    today: TODAY,
    move: {
      state: "TX",
      movingDay: "2027-06-30",
      facts: { new_home_known: true },
      ...overrides.move,
    },
    answers: [
      { question: "lease_end", notStated: false, value: "2027-06-30" },
      { question: "notice_days", notStated: false, value: 60 },
      { question: "notice_method", notStated: false, value: "letter" },
      ...(overrides.answers ?? []),
    ],
  };
  // Later answers replace earlier ones for the same question.
  const byQuestion = new Map(base.answers.map((a) => [a.question, a]));
  return { ...base, answers: [...byQuestion.values()] };
}

function task(plan: TaskSpec[], id: string): TaskSpec {
  const t = plan.find((x) => x.templateId === id);
  if (!t) throw new Error(`no task ${id} in plan`);
  return t;
}

describe("generatePlan for the seeded renter", () => {
  const plan = generatePlan(SEEDED);

  it("gives every task a valid shape and a why", () => {
    for (const t of plan) {
      expect(() => TaskSpec.parse(t), t.templateId).not.toThrow();
      expect(t.why.length, t.templateId).toBeGreaterThan(0);
    }
  });

  it("has every core task, the locks task for a known new home, and nothing in the past", () => {
    expect(plan.map((t) => t.templateId)).toEqual(
      expect.arrayContaining([...CORE_TASKS.map((t) => t.id), "ask_about_locks"]),
    );
    for (const t of plan) expect(t.dueDate >= TODAY, t.templateId).toBe(true);
  });

  it("makes a notice that is already late due today", () => {
    expect(task(plan, "send_notice").dueDate).toBe(TODAY);
  });

  it("is sorted by due date", () => {
    const dates = plan.map((t) => t.dueDate);
    expect(dates).toEqual([...dates].sort());
  });

  it("is a pure function", () => {
    expect(generatePlan(SEEDED)).toEqual(plan);
  });
});

describe("send_notice", () => {
  it("counts back the lease's notice days from the lease end", () => {
    const t = task(generatePlan(early()), "send_notice");
    expect(t.dueDate).toBe(addDays("2027-06-30", -60));
    expect(t.dateSource).toEqual({ kind: "lease_answer", key: "notice_days" });
    expect(t.howTo).toContain("Send it by letter");
  });

  it("moves 3 days earlier for certified mail", () => {
    const t = task(
      generatePlan(
        early({
          answers: [{ question: "notice_method", notStated: false, value: "certified_mail" }],
        }),
      ),
      "send_notice",
    );
    expect(t.offsetDays).toBe(-(60 + CERTIFIED_MAIL_DAYS));
    expect(t.dueDate).toBe(addDays("2027-06-30", -63));
    expect(t.howTo).toContain("certified mail");
  });

  it("falls back to the state default when notice days are not stated, and says so", () => {
    const t = task(
      generatePlan(early({ answers: [{ question: "notice_days", notStated: true, value: null }] })),
      "send_notice",
    );
    expect(t.offsetDays).toBe(-EXPECTED_TX_NOTICE_DAYS);
    expect(t.dateSource).toEqual({ kind: "state_rule", state: "TX" });
    expect(t.why).toContain("one-month notice");
    expect(t.why).toContain(`${EXPECTED_TX_NOTICE_DAYS} days`);
  });

  it("uses a generic default for a state with no rule yet", () => {
    const t = task(
      generatePlan(
        early({
          move: { state: "OH" },
          answers: [{ question: "notice_days", notStated: true, value: null }],
        }),
      ),
      "send_notice",
    );
    expect(t.offsetDays).toBe(-30);
    expect(t.dateSource).toEqual({ kind: "state_rule", state: "ZZ" });
  });

  it("recommends a kept letter when the method is not stated", () => {
    const t = task(
      generatePlan(
        early({ answers: [{ question: "notice_method", notStated: true, value: null }] }),
      ),
      "send_notice",
    );
    expect(t.offsetDays).toBe(-60);
    expect(t.howTo).toContain("written letter");
  });

  it("counts back from Moving Day when the lease end is not stated", () => {
    const t = task(
      generatePlan(
        early({
          move: { movingDay: "2027-05-31" },
          answers: [{ question: "lease_end", notStated: true, value: null }],
        }),
      ),
      "send_notice",
    );
    expect(t.anchor).toBe("moving_day");
    expect(t.dueDate).toBe(addDays("2027-05-31", -60));
    expect(t.why).toContain("Check the date with your landlord");
  });

  it("treats an unanswered question like not stated", () => {
    const input = early();
    const t = task(
      generatePlan({
        ...input,
        answers: input.answers.filter((a) => a.question !== "notice_days"),
      }),
      "send_notice",
    );
    expect(t.dateSource.kind).toBe("state_rule");
  });
});

describe("other core task rules", () => {
  it("books movers 30 days out for a long-distance move", () => {
    const near = task(generatePlan(early()), "book_movers");
    const far = task(
      generatePlan(
        early({ move: { facts: { new_home_known: true, distance_over_100_miles: true } } }),
      ),
      "book_movers",
    );
    expect(near.offsetDays).toBe(-21);
    expect(far.offsetDays).toBe(-30);
    expect(far.dateSource).toEqual({ kind: "move_fact", key: "distance_over_100_miles" });
  });

  it("only covers stopping utilities until the new home is known", () => {
    const t = task(
      generatePlan(early({ move: { facts: { new_home_known: false } } })),
      "set_up_utilities",
    );
    expect(t.howTo).toContain("stop at your old home");
    expect(t.howTo).not.toContain("start at your new home");
  });

  it("lists the lease's cleaning rules", () => {
    const t = task(
      generatePlan(
        early({
          answers: [
            {
              question: "cleaning_rules",
              notStated: false,
              value: {
                rules: ["professional_cleaning", "carpet_cleaning"],
                note: "Receipt required",
              },
            },
          ],
        }),
      ),
      "clean_to_standard",
    );
    expect(t.howTo).toContain("professional cleaning and carpet cleaning");
    expect(t.howTo).toContain("Receipt required");
  });

  it("asks for a standard clean with photos when cleaning rules are not stated", () => {
    const t = task(
      generatePlan(
        early({ answers: [{ question: "cleaning_rules", notStated: true, value: null }] }),
      ),
      "clean_to_standard",
    );
    expect(t.howTo).toContain("photograph every room");
  });

  it("makes the walkthrough required, optional, or an ask, from the lease answer", () => {
    const required = task(
      generatePlan(
        early({ answers: [{ question: "walkthrough", notStated: false, value: true }] }),
      ),
      "walkthrough",
    );
    const notRequired = task(
      generatePlan(
        early({ answers: [{ question: "walkthrough", notStated: false, value: false }] }),
      ),
      "walkthrough",
    );
    const unknown = task(
      generatePlan(early({ answers: [{ question: "walkthrough", notStated: true, value: null }] })),
      "walkthrough",
    );
    expect(required.optional).toBe(false);
    expect(notRequired.optional).toBe(true);
    expect(unknown.title).toBe("Ask your landlord for a walkthrough");
    expect(unknown.optional).toBe(false);
  });

  it("dates move-out tasks from the move-out day when it differs from Moving Day", () => {
    const t = task(generatePlan(early({ move: { moveOut: "2027-07-02" } })), "return_keys");
    expect(t.dueDate).toBe("2027-07-02");
  });
});

describe("library tasks added by move facts", () => {
  const ids = (facts: MoveInput["facts"]) =>
    generatePlan(early({ move: { facts } })).map((t) => t.templateId);

  it("adds nothing from the library when no fact is true", () => {
    expect(ids({}).length).toBe(CORE_TASKS.length);
  });

  it("adds pet tasks for a renter with pets", () => {
    expect(ids({ has_pets: true })).toEqual(
      expect.arrayContaining([
        "pet_check_new_home_rules",
        "pet_vet_records",
        "pet_moving_day_plan",
        "pet_update_microchip",
      ]),
    );
  });

  it("adds license and registration tasks for a state change", () => {
    expect(ids({ state_change: true })).toEqual(
      expect.arrayContaining(["new_state_drivers_license", "new_state_vehicle_registration"]),
    );
  });

  it("adds the doctors task for a long-distance move and the locks task once the new home is known", () => {
    expect(ids({ distance_over_100_miles: true })).toContain("find_new_doctor");
    expect(ids({ new_home_known: true })).toContain("ask_about_locks");
    expect(ids({ new_home_known: false })).not.toContain("ask_about_locks");
  });

  it("marks library tasks optional and core tasks required", () => {
    const plan = generatePlan(early({ move: { facts: { has_pets: true, new_home_known: true } } }));
    for (const t of plan) {
      const isCore = CORE_TASKS.some((c) => c.id === t.templateId);
      if (t.templateId !== "walkthrough") expect(t.optional, t.templateId).toBe(!isCore);
    }
  });

  it("asks about pets while applying when the new home isn't known yet", () => {
    const t = task(
      generatePlan(early({ move: { facts: { has_pets: true, new_home_known: false } } })),
      "pet_check_new_home_rules",
    );
    expect(t.howTo).toContain("When you apply");
  });
});

describe("diffPlan", () => {
  type Saved = Omit<TaskSpec, "templateId"> & SavedTask & { id: string };
  const save = (specs: TaskSpec[]): Saved[] =>
    specs.map((s, i) => ({ ...s, id: `t${i}`, touched: false }));

  it("changes nothing when the plan is regenerated from the same input", () => {
    const plan = generatePlan(early());
    expect(diffPlan(save(plan), plan)).toEqual({ add: [], update: [], remove: [] });
  });

  it("updates untouched tasks and never changes touched ones", () => {
    const saved = save(generatePlan(early()));
    const notice = saved.find((t) => t.templateId === "send_notice")!;
    notice.touched = true;
    notice.dueDate = "2027-04-15";

    const regenerated = generatePlan(early({ move: { movingDay: "2027-07-31" } }));
    const changes = diffPlan(saved, regenerated);

    expect(changes.update.map((u) => u.task.templateId)).toContain("book_movers");
    expect(changes.update.map((u) => u.task.templateId)).not.toContain("send_notice");
    expect(changes.remove).toEqual([]);
  });

  it("adds new tasks and removes untouched tasks that no longer apply", () => {
    const withPets = save(
      generatePlan(early({ move: { facts: { new_home_known: true, has_pets: true } } })),
    );
    const touchedPetTask = withPets.find((t) => t.templateId === "pet_vet_records")!;
    touchedPetTask.touched = true;

    const regenerated = generatePlan(
      early({ move: { facts: { new_home_known: true, has_pets: false, state_change: true } } }),
    );
    const changes = diffPlan(withPets, regenerated);

    expect(changes.add.map((s) => s.templateId).sort()).toEqual(
      ["new_state_drivers_license", "new_state_vehicle_registration"].sort(),
    );
    const removed = changes.remove.map((t) => t.templateId);
    expect(removed).toContain("pet_moving_day_plan");
    expect(removed).not.toContain("pet_vet_records");
  });

  it("updates an untouched task whose date source changed even if its date didn't", () => {
    const notStated = early({
      answers: [{ question: "notice_days", notStated: true, value: null }],
    });
    const rules = [
      { state: "TX", defaultNotice: DAYS_30, defaultNoticeSource: "a 30-day default" },
      { state: "OK", defaultNotice: DAYS_30, defaultNoticeSource: "a 30-day default" },
    ];
    const saved = save(generatePlan({ ...notStated, stateRules: rules }));
    const moved = generatePlan({
      ...notStated,
      move: { ...notStated.move, state: "OK" },
      stateRules: rules,
    });
    const changes = diffPlan(saved, moved);
    expect(changes.update.map((u) => u.task.templateId)).toEqual(["send_notice"]);
  });

  it("never touches tasks the renter wrote", () => {
    const own: Saved = {
      ...generatePlan(early())[0]!,
      id: "mine",
      templateId: null,
      touched: false,
    };
    const changes = diffPlan([own], []);
    expect(changes.remove).toEqual([]);
  });
});
