import { describe, expect, it } from "vitest";
import { CORE_TASKS } from "./core-tasks";
import { LIBRARY_TASKS, LibraryCategory, LibraryTaskTemplate } from "./library-tasks";

describe("LIBRARY_TASKS", () => {
  it("matches its schema", () => {
    for (const t of LIBRARY_TASKS) {
      expect(() => LibraryTaskTemplate.parse(t), t.id).not.toThrow();
    }
  });

  it("has between 15 and 25 tasks", () => {
    expect(LIBRARY_TASKS.length).toBeGreaterThanOrEqual(15);
    expect(LIBRARY_TASKS.length).toBeLessThanOrEqual(25);
  });

  it("covers every category", () => {
    const used = new Set(LIBRARY_TASKS.map((t) => t.category));
    for (const c of LibraryCategory.options) expect(used.has(c), c).toBe(true);
  });

  it("never repeats a core task or another library task", () => {
    const all = [...CORE_TASKS, ...LIBRARY_TASKS];
    expect(new Set(all.map((t) => t.id)).size).toBe(all.length);
    expect(new Set(all.map((t) => t.title.toLowerCase())).size).toBe(all.length);
  });
});
