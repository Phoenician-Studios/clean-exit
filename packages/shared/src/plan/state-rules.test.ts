import { describe, expect, it } from "vitest";
import { addDays, addMonths } from "./dates";
import { FALLBACK_STATE_RULE, noticeDaysBefore, stateRuleFor } from "./state-rules";

describe("stateRuleFor", () => {
  it("gives Texas its one-month notice from the State Facts", () => {
    expect(stateRuleFor("TX").defaultNotice).toEqual({ unit: "month", amount: 1 });
  });

  it("falls back to 30 days for a state with no rule yet", () => {
    expect(stateRuleFor("OH")).toBe(FALLBACK_STATE_RULE);
  });
});

describe("noticeDaysBefore", () => {
  it("uses a day count as is", () => {
    expect(noticeDaysBefore("2027-06-30", { unit: "day", amount: 30 })).toBe(30);
  });

  it.each([
    ["2027-03-31", 31],
    ["2027-03-15", 28],
    ["2028-03-15", 29],
    ["2027-05-31", 31],
    ["2027-07-15", 30],
  ])("counts one month before %s as %i days", (end, days) => {
    expect(noticeDaysBefore(end, { unit: "month", amount: 1 })).toBe(days);
  });

  it("leaves at least a full month, so notice on that day ends the tenancy in time", () => {
    for (const end of ["2027-03-31", "2027-05-31", "2027-12-31", "2028-02-29"]) {
      const sendBy = addDays(end, -noticeDaysBefore(end, { unit: "month", amount: 1 }));
      expect(addMonths(sendBy, 1) <= end).toBe(true);
    }
  });
});
