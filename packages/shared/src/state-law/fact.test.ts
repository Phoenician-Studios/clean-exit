import { describe, expect, it } from "vitest";
import { StateFact, StateFactKey } from "./fact";

const valid = {
  state: "TX",
  key: "deposit_return_days",
  value: { days: 30 },
  summary: "Your landlord must return your deposit within 30 days.",
  citation: "Tex. Prop. Code § 92.103(a)",
  statuteUrl: "https://statutes.capitol.texas.gov/Docs/PR/htm/PR.92.htm#92.103",
  effectiveDate: "1996-01-01",
  version: 1,
  checkedOn: "2026-12-23",
};

describe("StateFact", () => {
  it("accepts a well-formed fact", () => {
    expect(StateFact.safeParse(valid).success).toBe(true);
  });

  it("accepts a fact not yet checked against the official text", () => {
    expect(StateFact.safeParse({ ...valid, checkedOn: null }).success).toBe(true);
  });

  it("rejects a value that doesn't match its key", () => {
    expect(StateFact.safeParse({ ...valid, value: { unit: "month", amount: 1 } }).success).toBe(
      false,
    );
  });

  it("rejects an unknown key", () => {
    expect(StateFact.safeParse({ ...valid, key: "pet_rent" }).success).toBe(false);
  });

  it.each([
    ["a lower-case state", { state: "tx" }],
    ["a plain http link", { statuteUrl: "http://statutes.capitol.texas.gov/" }],
    ["version 0", { version: 0 }],
    ["an impossible date", { effectiveDate: "1996-02-30" }],
    ["an empty summary", { summary: "" }],
  ])("rejects %s", (_, change) => {
    expect(StateFact.safeParse({ ...valid, ...change }).success).toBe(false);
  });

  it("lists every key once", () => {
    expect(StateFactKey.options).toHaveLength(7);
    expect(new Set(StateFactKey.options).size).toBe(7);
  });
});
