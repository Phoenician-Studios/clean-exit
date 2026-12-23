import { env } from "cloudflare:workers";
import { beforeEach, describe, expect, it } from "vitest";
import { addDays, localDate, MovesResponse, PlanResponse, PlanTask } from "@clean-exit/shared";
import { clearData, loadSeeds } from "./seed-helpers";
import { insertOtherRenter, patchTask, request, signedInCookie } from "./sign-in-helpers";

/** The Renter's today, in their time zone. */
const today = () => localDate(new Date(), "America/Chicago");
/** The seed's dates come from SQLite's date('now'), which is UTC. */
const seedToday = () => new Date().toISOString().slice(0, 10);

let cookie: string;

beforeEach(async () => {
  await clearData();
  await loadSeeds();
  cookie = await signedInCookie();
});

async function taskRow(id: string) {
  return env.DB.prepare(
    "SELECT status, due_date, snoozed_until, skip_reason, edited_by_renter, offset_days FROM task WHERE id = ?",
  )
    .bind(id)
    .first<Record<string, unknown>>();
}

describe("signing in", () => {
  it.each([
    ["GET", "/moves"],
    ["GET", "/moves/seed-move/tasks"],
    ["PATCH", "/tasks/seed-task-mail"],
  ])("%s %s answers 401 without a session", async (method, path) => {
    const res = await request(path, undefined, { method });
    expect(res.status).toBe(401);
    expect(await res.json()).toMatchObject({ error: "unauthorized" });
  });

  it("answers 401 for an expired session", async () => {
    await env.DB.prepare("UPDATE session SET expires_at = ?")
      .bind(Date.now() - 1000)
      .run();
    expect((await request("/moves", cookie)).status).toBe(401);
  });

  it("answers 401 for a made-up session token", async () => {
    expect((await request("/moves", "ce_session=" + "0".repeat(64))).status).toBe(401);
  });

  it("leaves the health route open", async () => {
    expect((await request("/health", undefined)).status).toBe(200);
  });
});

describe("GET /api/v1/moves", () => {
  it("lists the Renter's Moves, soonest first", async () => {
    await insertOtherRenter();
    const body = MovesResponse.parse(await (await request("/moves", cookie)).json());
    expect(body.moves.map((m) => m.id)).toEqual(["seed-move-closed", "seed-move"]);
    expect(body.moves[1]).toEqual({
      id: "seed-move",
      movingDay: addDays(seedToday(), 45),
      status: "planning",
    });
  });
});

describe("GET /api/v1/moves/:id/tasks", () => {
  it("returns the seeded Plan with Moving Day, the Renter's time zone and every Task's why line", async () => {
    const res = await request("/moves/seed-move/tasks", cookie);
    expect(res.status).toBe(200);
    const body = PlanResponse.parse(await res.json());
    expect(body.movingDay).toBe(addDays(seedToday(), 45));
    expect(body.timeZone).toBe("America/Chicago");
    expect(body.tasks).toHaveLength(11);
    expect(body.tasks.every((t) => t.why.length > 0)).toBe(true);
    const dates = body.tasks.map((t) => t.dueDate);
    expect(dates).toEqual([...dates].sort());
  });

  it("answers 404 for another Renter's Move", async () => {
    const other = await insertOtherRenter();
    const res = await request(`/moves/${other.moveId}/tasks`, cookie);
    expect(res.status).toBe(404);
  });
});

describe("PATCH /api/v1/tasks/:id", () => {
  it("checks a Task off, and the change is there on the next read", async () => {
    const res = await patchTask("seed-task-mail", cookie, { action: "complete" });
    expect(res.status).toBe(200);
    expect(PlanTask.parse(await res.json())).toMatchObject({
      id: "seed-task-mail",
      status: "done",
    });

    const plan = PlanResponse.parse(await (await request("/moves/seed-move/tasks", cookie)).json());
    expect(plan.tasks.find((t) => t.id === "seed-task-mail")?.status).toBe("done");
  });

  it("skips a Task with a reason, and reopening clears it", async () => {
    await patchTask("seed-task-walkthrough", cookie, { action: "skip", reason: "Not required" });
    expect(await taskRow("seed-task-walkthrough")).toMatchObject({
      status: "dismissed",
      skip_reason: "Not required",
    });

    await patchTask("seed-task-walkthrough", cookie, { action: "reopen" });
    expect(await taskRow("seed-task-walkthrough")).toMatchObject({
      status: "open",
      skip_reason: null,
    });
  });

  it("snoozes only that Task's date and marks it edited by the Renter", async () => {
    const before = await env.DB.prepare("SELECT id, due_date FROM task ORDER BY id").all();
    const until = addDays(today(), 20);

    const res = await patchTask("seed-task-movers", cookie, { action: "snooze", until });

    expect(res.status).toBe(200);
    expect(await taskRow("seed-task-movers")).toMatchObject({
      status: "snoozed",
      due_date: until,
      snoozed_until: until,
      edited_by_renter: 1,
      offset_days: -30,
    });
    const after = await env.DB.prepare("SELECT id, due_date FROM task ORDER BY id").all();
    const changed = after.results.filter((row, i) => row.due_date !== before.results[i]?.due_date);
    expect(changed.map((row) => row.id)).toEqual(["seed-task-movers"]);
  });

  it("refuses to snooze into the past", async () => {
    const res = await patchTask("seed-task-movers", cookie, {
      action: "snooze",
      until: addDays(today(), -1),
    });
    expect(res.status).toBe(422);
    expect(await res.json()).toMatchObject({ error: "snooze_in_past" });
  });

  it.each([
    ["an unknown action", { action: "delete" }],
    ["a snooze without a date", { action: "snooze" }],
    ["a reason that is too long", { action: "skip", reason: "x".repeat(201) }],
    ["no body", undefined],
  ])("answers 400 for %s", async (_name, body) => {
    const res = await patchTask("seed-task-mail", cookie, body);
    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({ error: "invalid_request" });
  });

  it("answers 404 for another Renter's Task and leaves it alone", async () => {
    const other = await insertOtherRenter();
    const res = await patchTask(other.taskId, cookie, { action: "complete" });
    expect(res.status).toBe(404);
    expect(await taskRow(other.taskId)).toMatchObject({ status: "open" });
  });

  it("answers 404 for a Task that doesn't exist", async () => {
    expect((await patchTask("nope", cookie, { action: "complete" })).status).toBe(404);
  });
});

async function addCustomTask(title: string) {
  const res = await request("/moves/seed-move/tasks", cookie, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ kind: "custom", title, dueDate: addDays(today(), 2) }),
  });
  return PlanTask.parse(await res.json());
}

describe("editing a Task", () => {
  it("rewrites a Custom Task's title, date and notes", async () => {
    const added = await addCustomTask("Call Mum");
    const dueDate = addDays(today(), 5);
    const res = await patchTask(added.id, cookie, {
      action: "edit",
      title: "Call Mum and Dad",
      dueDate,
      notes: "Sunday evening",
    });
    expect(res.status).toBe(200);
    expect(PlanTask.parse(await res.json())).toMatchObject({
      title: "Call Mum and Dad",
      dueDate,
      howTo: "Sunday evening",
    });
  });

  it("answers 422 for a Task the Renter didn't write", async () => {
    const res = await patchTask("seed-task-mail", cookie, {
      action: "edit",
      title: "Something else",
      dueDate: addDays(today(), 5),
    });
    expect(res.status).toBe(422);
    expect(await res.json()).toMatchObject({ error: "not_editable" });
  });
});

describe("DELETE /api/v1/tasks/:id", () => {
  const remove = (id: string, withCookie: string | undefined = cookie) =>
    request(`/tasks/${id}`, withCookie, { method: "DELETE" });

  it("deletes a Task the Renter added", async () => {
    const added = await addCustomTask("Call Mum");
    expect((await remove(added.id)).status).toBe(204);
    expect(await taskRow(added.id)).toBeNull();
    // Library Tasks the Renter added can go too.
    expect((await remove("seed-task-declutter")).status).toBe(204);
  });

  it("answers 422 for a Core Task and keeps it", async () => {
    const res = await remove("seed-task-mail");
    expect(res.status).toBe(422);
    expect(await res.json()).toMatchObject({ error: "not_deletable" });
    expect(await taskRow("seed-task-mail")).not.toBeNull();
  });

  it("answers 401 without a session and 404 for another Renter's Task", async () => {
    const { taskId } = await insertOtherRenter();
    expect((await request("/tasks/seed-task-mail", undefined, { method: "DELETE" })).status).toBe(
      401,
    );
    expect((await remove(taskId)).status).toBe(404);
    expect(await taskRow(taskId)).not.toBeNull();
  });
});
