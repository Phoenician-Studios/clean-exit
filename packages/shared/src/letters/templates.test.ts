import { describe, expect, it } from "vitest";
import { LetterField, LetterKind, LetterTemplate } from "./template";
import { LETTER_TASK, LETTER_TEMPLATES } from "./templates";

describe("LETTER_TEMPLATES", () => {
  it("has one valid template for each kind of letter", () => {
    expect(LETTER_TEMPLATES.map((t) => t.kind).sort()).toEqual([...LetterKind.options].sort());
    for (const t of LETTER_TEMPLATES) expect(LetterTemplate.parse(t)).toEqual(t);
  });

  it("only uses fields it can fill", () => {
    for (const t of LETTER_TEMPLATES) {
      const used = [...`${t.subject}\n${t.body}`.matchAll(/\{\{(\w+)\}\}/g)].map((m) => m[1]);
      for (const field of used) expect(LetterField.options).toContain(field);
    }
  });

  it("maps each letter to the Task it completes", () => {
    expect(Object.keys(LETTER_TASK).sort()).toEqual([...LetterKind.options].sort());
  });
});
