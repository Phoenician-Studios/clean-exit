import { env } from "cloudflare:workers";
import { beforeEach, describe, expect, it } from "vitest";
import { clearData } from "./seed-helpers";

const TABLES = [
  "account",
  "deposit_case",
  "home",
  "job",
  "lease_answer",
  "lease_terms_change",
  "letter",
  "letter_template",
  "move",
  "photo",
  "reminder",
  "reminder_channel",
  "renter",
  "session",
  "state_fact",
  "task",
  "verification",
];

async function insertRenter(id = "r1") {
  await env.DB.prepare(
    "INSERT INTO renter (id, name, email, created_at, updated_at) VALUES (?, 'A', ?, 0, 0)",
  )
    .bind(id, `${id}@example.com`)
    .run();
}

async function insertMove(status = "planning", movingDay = "2027-03-01") {
  await insertRenter();
  return env.DB.prepare(
    "INSERT INTO move (id, renter_id, moving_day, status) VALUES ('m1', 'r1', ?, ?)",
  )
    .bind(movingDay, status)
    .run();
}

describe("the first migration", () => {
  beforeEach(clearData);

  it("creates every table on an empty database", async () => {
    const { results } = await env.DB.prepare(
      "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE '\\_%' ESCAPE '\\' AND name NOT IN ('d1_migrations', 'sqlite_sequence') ORDER BY name",
    ).all<{ name: string }>();
    expect(results.map((r) => r.name)).toEqual(TABLES);
  });

  it("rejects a value outside an enum", async () => {
    await expect(insertMove("packing")).rejects.toThrow(/CHECK constraint failed/);
  });

  it("rejects a date that isn't YYYY-MM-DD", async () => {
    await expect(insertMove("planning", "03/01/2027")).rejects.toThrow(/CHECK constraint/);
  });

  it("keeps one Lease Answer per question, and no value when not stated", async () => {
    await insertMove();
    const insert = (id: string, value: string | null, notStated: number) =>
      env.DB.prepare(
        "INSERT INTO lease_answer (id, move_id, question, value, not_stated) VALUES (?, 'm1', 'deposit', ?, ?)",
      )
        .bind(id, value, notStated)
        .run();

    await expect(insert("a1", null, 0)).rejects.toThrow(/CHECK constraint/);
    await expect(insert("a1", "100", 1)).rejects.toThrow(/CHECK constraint/);
    await insert("a1", "150000", 0);
    await expect(insert("a2", "1", 0)).rejects.toThrow(/UNIQUE constraint/);
  });

  it("rejects negative money", async () => {
    await insertRenter();
    await expect(
      env.DB.prepare(
        "INSERT INTO move (id, renter_id, moving_day, budget_cents) VALUES ('m1', 'r1', '2027-03-01', -1)",
      ).run(),
    ).rejects.toThrow(/CHECK constraint/);
  });

  it("deletes a Renter's Moves and Tasks with the Renter", async () => {
    await insertMove();
    await env.DB.prepare(
      "INSERT INTO task (id, move_id, origin, title, why, how_to, anchor, offset_days, due_date, date_source) VALUES ('t1', 'm1', 'custom', 'T', 'W', 'H', 'moving_day', -1, '2027-02-28', '{}')",
    ).run();
    await env.DB.prepare("DELETE FROM renter WHERE id = 'r1'").run();
    const left = await env.DB.prepare("SELECT count(*) AS n FROM task").first<{ n: number }>();
    expect(left?.n).toBe(0);
  });
});
