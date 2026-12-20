import { describe, expect, it } from "vitest";
import { LEASE_QUESTIONS } from "../lease/questions";
import { CORE_TASKS } from "./core-tasks";
import { TaskTemplate, type TaskAnchor } from "./task-template";

/** Lease answers that feed features other than Core Tasks. */
const NON_TASK_CONSUMERS = ["deposit_tracker", "demand_letter", "lease_end_anchor"];

describe("CORE_TASKS", () => {
  it("matches its schema", () => {
    for (const t of CORE_TASKS) expect(() => TaskTemplate.parse(t), t.id).not.toThrow();
  });

  it("has at most 10 tasks with unique ids and titles", () => {
    expect(CORE_TASKS.length).toBeLessThanOrEqual(10);
    expect(new Set(CORE_TASKS.map((t) => t.id)).size).toBe(CORE_TASKS.length);
    expect(new Set(CORE_TASKS.map((t) => t.title)).size).toBe(CORE_TASKS.length);
  });

  it("names a not-stated fallback for every lease answer it depends on", () => {
    for (const t of CORE_TASKS) {
      for (const a of t.adjustedBy) {
        if (a.source === "lease_answer") expect(a.whenNotStated.length, t.id).toBeGreaterThan(0);
      }
    }
  });

  it("agrees with the lease questions on which tasks read which answers", () => {
    const coreIds = new Set<string>(CORE_TASKS.map((t) => t.id));
    for (const q of LEASE_QUESTIONS) {
      for (const id of q.usedBy) {
        expect(coreIds.has(id) || NON_TASK_CONSUMERS.includes(id), `${q.key} -> ${id}`).toBe(true);
      }
    }
    for (const t of CORE_TASKS) {
      for (const a of t.adjustedBy) {
        if (a.source !== "lease_answer") continue;
        const q = LEASE_QUESTIONS.find((x) => x.key === a.key);
        expect(q?.usedBy as readonly string[] | undefined, `${t.id} reads ${a.key}`).toContain(
          t.id,
        );
      }
    }
  });
});

describe("sample plan: Texas renter moving in 30 days, 60 days' notice", () => {
  // Mirrors what plan generation (CE-39) will do with anchors, offsets and ifPastDue.
  const DAY = 86_400_000;
  const today = Date.UTC(2027, 0, 4);
  const movingDay = today + 30 * DAY;
  const anchors: Record<TaskAnchor, number> = {
    moving_day: movingDay,
    lease_end: movingDay,
    move_out: movingDay,
  };
  const noticeDays = 60;

  const plan = CORE_TASKS.map((t) => {
    const offset = t.id === "send_notice" ? -noticeDays : t.offsetDays;
    const computed = anchors[t.anchor] + offset * DAY;
    return { id: t.id, due: computed < today && t.ifPastDue === "due_today" ? today : computed };
  });

  it("has no task due in the past", () => {
    for (const t of plan) expect(t.due, t.id).toBeGreaterThanOrEqual(today);
  });

  it("makes a late notice due today rather than in the past", () => {
    expect(plan.find((t) => t.id === "send_notice")?.due).toBe(today);
  });
});
