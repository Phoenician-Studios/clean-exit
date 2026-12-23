import { describe, expect, it } from "vitest";
import { AddTaskRequest, TASK_TITLE_MAX_LENGTH } from "./add-task-api";
import { TaskChange } from "./task-api";

describe("AddTaskRequest", () => {
  it("accepts a Library Task with a date", () => {
    expect(
      AddTaskRequest.parse({ kind: "library", templateId: "declutter", dueDate: "2027-04-01" }),
    ).toEqual({ kind: "library", templateId: "declutter", dueDate: "2027-04-01" });
  });

  it("trims a Custom Task's title and notes, and notes are optional", () => {
    expect(
      AddTaskRequest.parse({
        kind: "custom",
        title: "  Return the library books ",
        dueDate: "2027-04-01",
        notes: " Two of them ",
      }),
    ).toEqual({
      kind: "custom",
      title: "Return the library books",
      dueDate: "2027-04-01",
      notes: "Two of them",
    });
    expect(
      AddTaskRequest.safeParse({ kind: "custom", title: "Call Mum", dueDate: "2027-04-01" })
        .success,
    ).toBe(true);
  });

  it("refuses a blank or overlong title, and a missing or invalid date", () => {
    const custom = (fields: object) =>
      AddTaskRequest.safeParse({ kind: "custom", dueDate: "2027-04-01", ...fields }).success;
    expect(custom({ title: "   " })).toBe(false);
    expect(custom({ title: "x".repeat(TASK_TITLE_MAX_LENGTH + 1) })).toBe(false);
    expect(custom({ title: "Call Mum", dueDate: "2027-02-30" })).toBe(false);
    expect(AddTaskRequest.safeParse({ kind: "library", templateId: "declutter" }).success).toBe(
      false,
    );
  });
});

describe("TaskChange edit", () => {
  it("carries the same fields as a new Custom Task", () => {
    expect(
      TaskChange.parse({ action: "edit", title: " Call Mum ", dueDate: "2027-04-01" }),
    ).toEqual({ action: "edit", title: "Call Mum", dueDate: "2027-04-01" });
  });
});
