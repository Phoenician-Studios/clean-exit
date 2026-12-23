import { env } from "cloudflare:workers";
import { beforeEach, describe, expect, it } from "vitest";
import { LeaseQuestionKey, TaskStatus } from "@clean-exit/shared";
import { clearData, loadSeeds } from "./seed-helpers";

const today = () => new Date().toISOString().slice(0, 10);
const daysFromToday = (n: number) =>
  new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);

async function all<T>(sql: string): Promise<T[]> {
  return (await env.DB.prepare(sql).all<T>()).results;
}

describe("the seeded Renter", () => {
  beforeEach(async () => {
    await clearData();
    await loadSeeds();
  });

  it("has a Texas Move with Moving Day 45 days out, and both homes", async () => {
    const [move] = await all<{ moving_day: string; status: string }>(
      "SELECT moving_day, status FROM move WHERE id = 'seed-move'",
    );
    expect(move).toEqual({ moving_day: daysFromToday(45), status: "planning" });
    const homes = await all<{ role: string; state: string }>(
      "SELECT role, state FROM home WHERE move_id = 'seed-move' ORDER BY role",
    );
    expect(homes).toEqual([
      { role: "new", state: "TX" },
      { role: "old", state: "TX" },
    ]);
  });

  it("answers all six Lease Questions, with exactly one not stated", async () => {
    const answers = await all<{ question: string; not_stated: number }>(
      "SELECT question, not_stated FROM lease_answer WHERE move_id = 'seed-move'",
    );
    expect(answers.map((a) => a.question).sort()).toEqual([...LeaseQuestionKey.options].sort());
    expect(answers.filter((a) => a.not_stated === 1)).toHaveLength(1);
  });

  it("has about ten Tasks covering every status, with dates that match their offsets", async () => {
    const tasks = await all<{
      status: string;
      offset_days: number;
      due_date: string;
      snoozed_until: string | null;
      edited_by_renter: number;
    }>(
      "SELECT status, offset_days, due_date, snoozed_until, edited_by_renter FROM task WHERE move_id = 'seed-move'",
    );
    expect(tasks.length).toBeGreaterThanOrEqual(8);
    expect(new Set(tasks.map((t) => t.status))).toEqual(new Set(TaskStatus.options));
    // Every anchor equals Moving Day in the seed, so each date is Moving Day plus the offset,
    // except where the Renter snoozed a Task to a date of their own.
    for (const t of tasks) {
      if (t.status === "snoozed") {
        expect(t.due_date).toBe(t.snoozed_until);
        expect(t.edited_by_renter).toBe(1);
      } else {
        expect(t.due_date).toBe(daysFromToday(45 + t.offset_days));
      }
    }
    // One open Task is already overdue, so the Plan has something to flag.
    expect(tasks.filter((t) => t.status === "open" && t.due_date < daysFromToday(0))).toHaveLength(
      1,
    );
  });

  it("has one Reminder already due", async () => {
    const due = await all<{ id: string }>(
      `SELECT id FROM reminder WHERE status = 'scheduled' AND fire_at <= '${new Date().toISOString()}'`,
    );
    expect(due).toHaveLength(1);
  });

  it("has a closed Move with a Deposit case", async () => {
    const [deposit] = await all<{ status: string; due_by: string }>(
      "SELECT m.status, d.due_by FROM move m JOIN deposit_case d ON d.move_id = m.id WHERE m.id = 'seed-move-closed'",
    );
    expect(deposit?.status).toBe("closed");
    expect(deposit!.due_by < today()).toBe(true);
  });

  it("loads the Texas State Facts", async () => {
    const [row] = await all<{ value: string }>(
      "SELECT value FROM state_fact WHERE state = 'TX' AND key = 'deposit_return_days'",
    );
    expect(JSON.parse(row!.value)).toEqual({ days: 30 });
  });

  it("can be loaded again without duplicating anything", async () => {
    await loadSeeds();
    const [count] = await all<{ n: number }>("SELECT count(*) AS n FROM move");
    expect(count?.n).toBe(2);
  });
});
