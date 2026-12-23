import { env } from "cloudflare:workers";
import { beforeEach, describe, expect, it } from "vitest";
import { LeaseAnswersResponse } from "@clean-exit/shared";
import { clearData, loadSeeds } from "./seed-helpers";
import { insertOtherRenter, request, signedInCookie } from "./sign-in-helpers";

let cookie: string;

beforeEach(async () => {
  await clearData();
  await loadSeeds();
  cookie = await signedInCookie();
});

function putLease(moveId: string, body: unknown, signedIn = true) {
  return request(`/moves/${moveId}/lease`, signedIn ? cookie : undefined, {
    method: "PUT",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

async function termsChanges(moveId = "seed-move") {
  const { results } = await env.DB.prepare(
    "SELECT questions, applied_at FROM lease_terms_change WHERE move_id = ? ORDER BY changed_at",
  )
    .bind(moveId)
    .all<{ questions: string; applied_at: string | null }>();
  return results.map((r) => ({ questions: JSON.parse(r.questions), appliedAt: r.applied_at }));
}

const byQuestion = (body: LeaseAnswersResponse, question: string) =>
  body.answers.find((a) => a.question === question);

describe("GET /api/v1/moves/:id/lease", () => {
  it("returns the seeded answers, with walkthrough marked not stated", async () => {
    const res = await request("/moves/seed-move/lease", cookie);
    expect(res.status).toBe(200);
    const body = LeaseAnswersResponse.parse(await res.json());
    expect(body.answers).toHaveLength(6);
    expect(byQuestion(body, "walkthrough")).toMatchObject({ notStated: true, value: null });
    expect(byQuestion(body, "deposit")).toMatchObject({ notStated: false, value: 150000 });
  });

  it("answers 401 without a session and 404 for another Renter's Move", async () => {
    expect((await request("/moves/seed-move/lease", undefined)).status).toBe(401);
    const other = await insertOtherRenter();
    expect((await request(`/moves/${other.moveId}/lease`, cookie)).status).toBe(404);
  });
});

describe("PUT /api/v1/moves/:id/lease", () => {
  it("saves a changed answer and records one terms change for it", async () => {
    const res = await putLease("seed-move", {
      answers: [{ question: "notice_days", notStated: false, value: 30 }],
    });

    expect(res.status).toBe(200);
    const body = LeaseAnswersResponse.parse(await res.json());
    expect(byQuestion(body, "notice_days")).toMatchObject({ value: 30 });
    expect(byQuestion(body, "deposit")).toMatchObject({ value: 150000 });
    expect(await termsChanges()).toEqual([{ questions: ["notice_days"], appliedAt: null }]);
  });

  it("stores not stated as not stated, not as an empty value", async () => {
    await putLease("seed-move", {
      answers: [{ question: "deposit", notStated: true, value: null }],
    });

    const row = await env.DB.prepare(
      "SELECT value, not_stated FROM lease_answer WHERE move_id = 'seed-move' AND question = 'deposit'",
    ).first();
    expect(row).toEqual({ value: null, not_stated: 1 });
  });

  it("records nothing when every answer is saved as it was", async () => {
    await putLease("seed-move", {
      answers: [
        { question: "notice_days", notStated: false, value: 60 },
        { question: "walkthrough", notStated: true, value: null },
      ],
    });
    expect(await termsChanges()).toEqual([]);
  });

  it("lists only the questions that changed when several are saved together", async () => {
    await putLease("seed-move", {
      answers: [
        { question: "notice_days", notStated: false, value: 60 },
        { question: "walkthrough", notStated: false, value: true },
        { question: "cleaning_rules", notStated: false, value: { rules: [] } },
      ],
    });
    expect((await termsChanges())[0]?.questions).toEqual(["walkthrough", "cleaning_rules"]);
  });

  it("answers a question for the first time on a Move with no answers", async () => {
    await env.DB.prepare("DELETE FROM lease_answer WHERE move_id = 'seed-move'").run();
    const res = await putLease("seed-move", {
      answers: [{ question: "lease_end", notStated: false, value: "2027-06-30" }],
    });
    const body = LeaseAnswersResponse.parse(await res.json());
    expect(body.answers).toEqual([
      expect.objectContaining({
        question: "lease_end",
        value: "2027-06-30",
        answeredAt: expect.any(String),
      }),
    ]);
  });

  it.each([
    [
      "a value of the wrong type",
      { answers: [{ question: "deposit", notStated: false, value: "lots" }] },
    ],
    ["not stated with a value", { answers: [{ question: "deposit", notStated: true, value: 5 }] }],
    [
      "a question that doesn't exist",
      { answers: [{ question: "pets", notStated: true, value: null }] },
    ],
    [
      "the same question twice",
      {
        answers: [
          { question: "walkthrough", notStated: false, value: true },
          { question: "walkthrough", notStated: false, value: false },
        ],
      },
    ],
    ["no answers", { answers: [] }],
  ])("answers 400 for %s and saves nothing", async (_name, body) => {
    const res = await putLease("seed-move", body);
    expect(res.status).toBe(400);
    expect(await termsChanges()).toEqual([]);
  });

  it("answers 404 for another Renter's Move and leaves its answers alone", async () => {
    const other = await insertOtherRenter();
    const res = await putLease(other.moveId, {
      answers: [{ question: "walkthrough", notStated: false, value: true }],
    });
    expect(res.status).toBe(404);
    expect(await termsChanges(other.moveId)).toEqual([]);
  });

  it("answers 401 without a session", async () => {
    const res = await putLease("seed-move", { answers: [] }, false);
    expect(res.status).toBe(401);
  });
});
