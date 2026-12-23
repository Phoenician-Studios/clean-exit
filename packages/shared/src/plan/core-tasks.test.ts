import { describe, expect, it } from "vitest";
import { LEASE_QUESTIONS } from "../lease/questions";
import { factFor } from "../state-law";
import { CORE_TASKS } from "./core-tasks";
import { TaskTemplate } from "./task-template";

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

  it("quotes the Texas deposit deadline from the State Facts", () => {
    const returnKeys = CORE_TASKS.find((t) => t.id === "return_keys")!;
    const days = factFor("TX", "deposit_return_days")!.value.days;
    expect(returnKeys.howTo).toContain(`${days} days from the day you move out`);
    expect(returnKeys.howTo).not.toContain("starts the deposit clock");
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
