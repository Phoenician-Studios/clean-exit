import { env } from "cloudflare:workers";
import { beforeEach, describe, expect, it } from "vitest";
import { addDays, localDate, LettersResponse, MarkLetterSentResponse } from "@clean-exit/shared";
import { clearData, loadSeeds } from "./seed-helpers";
import { insertOtherRenter, request, signedInCookie } from "./sign-in-helpers";

let cookie: string;

beforeEach(async () => {
  await clearData();
  await loadSeeds();
  cookie = await signedInCookie();
});

// The seeded Renter is in Chicago.
const today = () => localDate(new Date(), "America/Chicago");

async function letters(moveId = "seed-move") {
  const res = await request(`/moves/${moveId}/letters`, cookie);
  expect(res.status).toBe(200);
  return LettersResponse.parse(await res.json());
}

function markSent(body: unknown, moveId = "seed-move", signedIn = true) {
  return request(`/moves/${moveId}/letters`, signedIn ? cookie : undefined, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

async function taskStatus(templateId: string) {
  return env.DB.prepare("SELECT status FROM task WHERE move_id = 'seed-move' AND template_id = ?")
    .bind(templateId)
    .first<{ status: string }>();
}

describe("GET /api/v1/moves/:id/letters", () => {
  it("returns the three templates and the seeded Move's details, with nothing sent yet", async () => {
    const { templates, details, sent } = await letters();
    expect(templates.map((t) => t.kind)).toEqual([
      "forwarding_address",
      "notice",
      "utility_shutoff",
    ]);
    expect(details).toEqual({
      renterName: "Test Renter",
      oldAddress: "1200 Example St, Apt 4B, Austin, TX 78701",
      newAddress: "800 Sample Ave, Dallas, TX 75201",
      moveOutDate: addDays(today(), 45),
      timeZone: "America/Chicago",
    });
    expect(sent).toEqual([]);
  });

  it("serves the newest version of a template once a new one is loaded", async () => {
    await env.DB.prepare(
      "INSERT INTO letter_template (kind, version, title, subject, body, optional_fields) SELECT kind, 2, 'New title', subject, body, optional_fields FROM letter_template WHERE kind = 'notice'",
    ).run();
    const notice = (await letters()).templates.find((t) => t.kind === "notice")!;
    expect(notice).toMatchObject({ version: 2, title: "New title" });
  });

  it("answers 401 without a session and 404 for another Renter's Move", async () => {
    expect((await request("/moves/seed-move/letters", undefined)).status).toBe(401);
    const other = await insertOtherRenter();
    expect((await request(`/moves/${other.moveId}/letters`, cookie)).status).toBe(404);
  });
});

describe("POST /api/v1/moves/:id/letters", () => {
  it("saves the letter with its date and checks off its open Task", async () => {
    expect(await taskStatus("set_up_utilities")).toEqual({ status: "snoozed" });
    const res = await markSent({
      kind: "utility_shutoff",
      templateVersion: 1,
      body: "Please stop service.",
      sentOn: today(),
    });
    expect(res.status).toBe(201);
    const { letter, completedTaskId } = MarkLetterSentResponse.parse(await res.json());
    expect(letter).toMatchObject({
      kind: "utility_shutoff",
      body: "Please stop service.",
      sentOn: today(),
    });
    expect(completedTaskId).toBe("seed-task-utilities");
    expect(await taskStatus("set_up_utilities")).toEqual({ status: "done" });

    const { sent } = await letters();
    expect(sent).toEqual([letter]);
    const saved = await env.DB.prepare("SELECT template_version FROM letter WHERE id = ?")
      .bind(letter.id)
      .first();
    expect(saved).toEqual({ template_version: 1 });
  });

  it("saves the letter but changes no Task when its Task is already done", async () => {
    // The seed's Notice Task is already done.
    const res = await markSent({
      kind: "notice",
      templateVersion: 1,
      body: "My notice.",
      sentOn: addDays(today(), -3),
    });
    expect(res.status).toBe(201);
    expect(MarkLetterSentResponse.parse(await res.json()).completedTaskId).toBeNull();
    expect(await taskStatus("send_notice")).toEqual({ status: "done" });
  });

  it("records the template version the letter was written from, not the newest", async () => {
    await env.DB.prepare(
      "INSERT INTO letter_template (kind, version, title, subject, body, optional_fields) SELECT kind, 2, title, subject, body, optional_fields FROM letter_template WHERE kind = 'notice'",
    ).run();
    const res = await markSent({
      kind: "notice",
      templateVersion: 1,
      body: "My notice.",
      sentOn: today(),
    });
    expect(res.status).toBe(201);
    const { letter } = MarkLetterSentResponse.parse(await res.json());
    const saved = await env.DB.prepare("SELECT template_version FROM letter WHERE id = ?")
      .bind(letter.id)
      .first();
    expect(saved).toEqual({ template_version: 1 });
  });

  it("refuses a template version that doesn't exist", async () => {
    const res = await markSent({
      kind: "notice",
      templateVersion: 9,
      body: "My notice.",
      sentOn: today(),
    });
    expect(res.status).toBe(422);
    expect(await res.json()).toMatchObject({ error: "no_template" });
    expect((await letters()).sent).toEqual([]);
  });

  it("refuses a date in the future, a bad request and another Renter's Move", async () => {
    const letter = {
      kind: "notice",
      templateVersion: 1,
      body: "My notice.",
      sentOn: addDays(today(), 1),
    };
    expect((await markSent(letter)).status).toBe(422);
    expect((await markSent({ ...letter, sentOn: today(), body: "" })).status).toBe(400);
    expect((await markSent({ ...letter, sentOn: today() }, "seed-move", false)).status).toBe(401);
    const other = await insertOtherRenter();
    expect((await markSent({ ...letter, sentOn: today() }, other.moveId)).status).toBe(404);
    expect((await letters()).sent).toEqual([]);
  });
});
