import { describe, expect, it } from "vitest";
import { StateFact, StateFactKey } from "./fact";
import { TEXAS_FACTS } from "./texas";

describe("TEXAS_FACTS", () => {
  it("passes the schema check", () => {
    for (const fact of TEXAS_FACTS) expect(StateFact.parse(fact)).toEqual(fact);
  });

  it("has exactly one fact for every key", () => {
    expect(TEXAS_FACTS.map((f) => f.key).sort()).toEqual([...StateFactKey.options].sort());
  });

  it("links only to the Legislature's official statute site", () => {
    for (const fact of TEXAS_FACTS) {
      expect(new URL(fact.statuteUrl).host).toBe("statutes.capitol.texas.gov");
    }
  });

  it("has every value checked against the official text before it reaches a Renter", () => {
    for (const fact of TEXAS_FACTS) expect(fact.checkedOn, fact.key).not.toBeNull();
  });

  it("never dates a check before the law took effect, or in the future", () => {
    for (const fact of TEXAS_FACTS) {
      if (fact.checkedOn === null) continue; // Caught by the test above.
      expect(fact.checkedOn >= fact.effectiveDate).toBe(true);
      expect(fact.checkedOn <= new Date().toISOString().slice(0, 10)).toBe(true);
    }
  });

  it("keeps the deposit deadline and the bad-faith presumption in step", () => {
    const deadline = TEXAS_FACTS.find((f) => f.key === "deposit_return_days")!;
    const penalty = TEXAS_FACTS.find((f) => f.key === "bad_faith_penalty")!;
    const list = TEXAS_FACTS.find((f) => f.key === "itemized_deductions")!;
    expect(penalty.value.presumedAfterDays).toBe(deadline.value.days);
    expect(list.value.dueWithinDays).toBe(deadline.value.days);
  });
});
