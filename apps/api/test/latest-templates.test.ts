import { describe, expect, it } from "vitest";
import { LETTER_TEMPLATES } from "@clean-exit/shared";
import { latestTemplates } from "../src/letters/latest-templates";

describe("latestTemplates", () => {
  const notice = LETTER_TEMPLATES.find((t) => t.kind === "notice")!;

  it("keeps the highest version of each kind", () => {
    const rows = [notice, { ...notice, version: 3, title: "Newest" }, { ...notice, version: 2 }];
    expect(latestTemplates(rows)).toEqual([{ ...notice, version: 3, title: "Newest" }]);
  });

  it("refuses a row that doesn't fit the schema", () => {
    expect(() => latestTemplates([{ ...notice, kind: "eviction" }])).toThrow();
  });
});
