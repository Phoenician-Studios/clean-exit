import { describe, expect, it } from "vitest";
import type { StateFact } from "./fact";
import { factFor } from "./facts";

describe("factFor", () => {
  it("finds a launch-state fact with a typed value", () => {
    expect(factFor("TX", "deposit_return_days")?.value.days).toBe(30);
  });

  it("returns undefined for a state with no facts yet", () => {
    expect(factFor("OH", "deposit_return_days")).toBeUndefined();
  });

  it("returns undefined when the state has facts but not that one", () => {
    const facts: StateFact[] = [
      {
        state: "OK",
        key: "deposit_return_days",
        value: { days: 45 },
        summary: "Test fact.",
        citation: "Test",
        statuteUrl: "https://example.org/",
        effectiveDate: "2000-01-01",
        version: 1,
        checkedOn: null,
      },
    ];
    expect(factFor("OK", "deposit_return_days", facts)?.value.days).toBe(45);
    expect(factFor("OK", "default_notice_period", facts)).toBeUndefined();
  });
});
