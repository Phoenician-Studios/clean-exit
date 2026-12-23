import { beforeEach, describe, expect, it } from "vitest";
import {
  addDays,
  LIBRARY_TASKS,
  LibraryResponse,
  localDate,
  PlanResponse,
  PlanTask,
} from "@clean-exit/shared";
import { clearData, loadSeeds } from "./seed-helpers";
import { insertOtherRenter, request, signedInCookie } from "./sign-in-helpers";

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

const library = async () =>
  LibraryResponse.parse(await (await request("/moves/seed-move/library", cookie)).json());

function addTask(body: unknown, moveId = "seed-move", signedIn = true) {
  return request(`/moves/${moveId}/tasks`, signedIn ? cookie : undefined, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("GET /api/v1/moves/:id/library", () => {
  it("dates every Library Task for the Move and marks the ones already in the Plan", async () => {
    const { timeZone, tasks } = await library();
    expect(timeZone).toBe("America/Chicago");
    expect(tasks).toHaveLength(LIBRARY_TASKS.length);
    // The seed's Plan holds two Library Tasks.
    expect(tasks.filter((t) => t.inPlan).map((t) => t.templateId)).toEqual([
      "pet_vet_records",
      "declutter",
    ]);

    // Packing supplies count back from Moving Day, which the seed puts 45 days out.
    const template = LIBRARY_TASKS.find((t) => t.id === "get_packing_supplies")!;
    const offer = tasks.find((t) => t.templateId === "get_packing_supplies")!;
    const due = addDays(addDays(seedToday(), 45), template.offsetDays);
    expect(offer.suggestedDate).toBe(due < today() ? today() : due);
  });

  it("answers 401 without a session and 404 for another Renter's Move", async () => {
    const { moveId } = await insertOtherRenter();
    expect((await request("/moves/seed-move/library", undefined)).status).toBe(401);
    expect((await request(`/moves/${moveId}/library`, cookie)).status).toBe(404);
  });
});

describe("POST /api/v1/moves/:id/tasks", () => {
  it("adds a Library Task on its suggested date, and it can't be added twice", async () => {
    const offer = (await library()).tasks.find((t) => t.templateId === "get_packing_supplies")!;
    const res = await addTask({
      kind: "library",
      templateId: offer.templateId,
      dueDate: offer.suggestedDate,
    });
    expect(res.status).toBe(201);
    expect(PlanTask.parse(await res.json())).toMatchObject({
      origin: "library",
      title: offer.title,
      dueDate: offer.suggestedDate,
      optional: true,
      status: "open",
      editedByRenter: false,
    });
    expect((await library()).tasks.find((t) => t.templateId === offer.templateId)?.inPlan).toBe(
      true,
    );

    const again = await addTask({
      kind: "library",
      templateId: offer.templateId,
      dueDate: today(),
    });
    expect(again.status).toBe(409);
    expect(await again.json()).toMatchObject({ error: "already_in_plan" });
  });

  it("refuses a Library Task that was already in the Plan", async () => {
    const res = await addTask({ kind: "library", templateId: "declutter", dueDate: today() });
    expect(res.status).toBe(409);
  });

  it("marks a Library Task as edited when the Renter picked another date", async () => {
    const res = await addTask({
      kind: "library",
      templateId: "find_new_doctor",
      dueDate: addDays(today(), 100),
    });
    expect(PlanTask.parse(await res.json()).editedByRenter).toBe(true);
  });

  it("adds a Task in the Renter's own words, which shows in the Plan", async () => {
    const dueDate = addDays(today(), 3);
    const res = await addTask({
      kind: "custom",
      title: "Return the library books",
      dueDate,
      notes: "Two of them",
    });
    expect(res.status).toBe(201);
    const added = PlanTask.parse(await res.json());
    expect(added).toMatchObject({
      origin: "custom",
      title: "Return the library books",
      why: "",
      howTo: "Two of them",
      dueDate,
      optional: false,
      editedByRenter: true,
    });

    const plan = PlanResponse.parse(await (await request("/moves/seed-move/tasks", cookie)).json());
    expect(plan.tasks.map((t) => t.id)).toContain(added.id);
  });

  it("lets a Renter write any number of their own Tasks", async () => {
    for (const title of ["Call Mum", "Call Dad"]) {
      expect((await addTask({ kind: "custom", title, dueDate: today() })).status).toBe(201);
    }
  });

  it.each([
    [
      "an unknown Library Task",
      { kind: "library", templateId: "fly_to_the_moon", dueDate: "2099-01-01" },
    ],
    ["a blank title", { kind: "custom", title: "  ", dueDate: "2099-01-01" }],
    ["no date", { kind: "custom", title: "Call Mum" }],
    ["an unknown kind", { kind: "core", title: "Call Mum", dueDate: "2099-01-01" }],
  ])("answers 400 for %s", async (_name, body) => {
    expect((await addTask(body)).status).toBe(400);
  });

  it("answers 422 for a date that has already passed", async () => {
    const res = await addTask({ kind: "custom", title: "Call Mum", dueDate: addDays(today(), -1) });
    expect(res.status).toBe(422);
    expect(await res.json()).toMatchObject({ error: "due_in_past" });
  });

  it("answers 401 without a session and 404 for another Renter's Move", async () => {
    const { moveId } = await insertOtherRenter();
    const body = { kind: "custom", title: "Call Mum", dueDate: "2099-01-01" };
    expect((await addTask(body, "seed-move", false)).status).toBe(401);
    expect((await addTask(body, moveId)).status).toBe(404);
  });
});
