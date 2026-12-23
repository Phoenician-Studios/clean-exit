import type { LibraryOffer, PlanTask } from "@clean-exit/shared";
import { describe, expect, it } from "vitest";
import { canDelete, canEdit, checkTaskDraft, draftFromTask, groupOffers } from "./add-task";

const TODAY = "2027-03-01";

function offer(templateId: string, category: LibraryOffer["category"]): LibraryOffer {
  return {
    templateId,
    category,
    title: templateId,
    why: "",
    howTo: "",
    suggestedDate: TODAY,
    inPlan: false,
  };
}

describe("groupOffers", () => {
  it("groups by category in the order the categories first appear", () => {
    const groups = groupOffers([
      offer("vet", "pets"),
      offer("car", "vehicles_and_id"),
      offer("cat", "pets"),
    ]);
    expect(groups.map((g) => [g.label, g.offers.map((o) => o.templateId)])).toEqual([
      ["Pets", ["vet", "cat"]],
      ["Cars and ID", ["car"]],
    ]);
  });

  it("returns no groups for an empty library", () => {
    expect(groupOffers([])).toEqual([]);
  });
});

describe("checkTaskDraft", () => {
  const draft = { title: "  Return the cable box ", dueDate: "2027-03-05", notes: "" };

  it("trims the title and leaves out empty notes", () => {
    expect(checkTaskDraft(draft, TODAY)).toEqual({
      ok: true,
      fields: { title: "Return the cable box", dueDate: "2027-03-05" },
    });
  });

  it("keeps notes when there are some", () => {
    const result = checkTaskDraft({ ...draft, notes: " Store on 5th " }, TODAY);
    expect(result).toMatchObject({ ok: true, fields: { notes: "Store on 5th" } });
  });

  it("accepts today but not a past date", () => {
    expect(checkTaskDraft({ ...draft, dueDate: TODAY }, TODAY).ok).toBe(true);
    expect(checkTaskDraft({ ...draft, dueDate: "2027-02-28" }, TODAY)).toEqual({
      ok: false,
      errors: { dueDate: "Pick today or a later date." },
    });
  });

  it("reports every field that's wrong", () => {
    const result = checkTaskDraft({ title: " ", dueDate: "", notes: "x".repeat(601) }, TODAY);
    expect(result.ok).toBe(false);
    expect(Object.keys(!result.ok ? result.errors : {}).sort()).toEqual([
      "dueDate",
      "notes",
      "title",
    ]);
  });

  it("refuses a title over 60 characters", () => {
    const result = checkTaskDraft({ ...draft, title: "x".repeat(61) }, TODAY);
    expect(result).toMatchObject({ ok: false, errors: { title: expect.any(String) } });
  });
});

describe("draftFromTask", () => {
  it("opens the form with the Task's notes", () => {
    expect(draftFromTask({ title: "T", dueDate: TODAY, howTo: "Notes" })).toEqual({
      title: "T",
      dueDate: TODAY,
      notes: "Notes",
    });
  });
});

describe("canDelete and canEdit", () => {
  const origins: PlanTask["origin"][] = ["core", "rule", "library", "custom"];

  it("lets the Renter delete what they added and edit only what they wrote", () => {
    expect(origins.filter((origin) => canDelete({ origin }))).toEqual(["library", "custom"]);
    expect(origins.filter((origin) => canEdit({ origin }))).toEqual(["custom"]);
  });
});
