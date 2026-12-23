import { describe, expect, it } from "vitest";
import { createRegistry, defineJob } from "../src/jobs/registry";

const parseId = { parse: (input: unknown) => input as { id: string } };
const noop = async () => {};

describe("createRegistry", () => {
  it("finds a definition by its kind", () => {
    const ping = defineJob({ kind: "ping", payload: parseId, run: noop });
    const registry = createRegistry([ping]);
    expect(registry.get("ping")).toBe(ping);
    expect(registry.get("pong")).toBeUndefined();
  });

  it("refuses two definitions with the same kind", () => {
    const first = defineJob({ kind: "ping", payload: parseId, run: noop });
    const second = defineJob({ kind: "ping", payload: parseId, run: noop });
    expect(() => createRegistry([first, second])).toThrow('Job kind "ping" is defined twice');
  });

  it("can be empty", () => {
    expect(createRegistry([]).size).toBe(0);
  });
});
