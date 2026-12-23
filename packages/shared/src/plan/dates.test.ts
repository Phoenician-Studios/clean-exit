import { describe, expect, it } from "vitest";
import { addDays, addMonths, daysBetween } from "./dates";

describe("addDays and daysBetween", () => {
  it("cross month and year ends", () => {
    expect(addDays("2026-12-30", 3)).toBe("2027-01-02");
    expect(addDays("2027-03-01", -1)).toBe("2027-02-28");
    expect(daysBetween("2027-01-02", "2026-12-30")).toBe(-3);
  });
});

describe("addMonths", () => {
  it.each([
    ["2027-06-30", -1, "2027-05-30"],
    ["2027-01-15", -1, "2026-12-15"],
    ["2027-03-31", -1, "2027-02-28"],
    ["2028-03-31", -1, "2028-02-29"],
    ["2027-05-31", -1, "2027-04-30"],
    ["2027-01-31", 1, "2027-02-28"],
    ["2027-06-30", -3, "2027-03-30"],
    ["2027-06-30", 0, "2027-06-30"],
  ])("%s plus %i months is %s", (date, months, expected) => {
    expect(addMonths(date, months)).toBe(expected);
  });
});
