import { describe, expect, it } from "vitest";
import { addDays, addMonths, daysBetween, localDate } from "./dates";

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

describe("localDate", () => {
  const instant = new Date("2027-03-01T03:30:00Z");

  it("gives the date in the Renter's time zone, not in UTC", () => {
    expect(localDate(instant, "America/Chicago")).toBe("2027-02-28");
    expect(localDate(instant, "UTC")).toBe("2027-03-01");
  });

  it("handles a time zone ahead of UTC", () => {
    expect(localDate(new Date("2027-12-31T20:00:00Z"), "Asia/Tokyo")).toBe("2028-01-01");
  });

  it("throws on a time zone that doesn't exist", () => {
    expect(() => localDate(instant, "Mars/Olympus")).toThrow();
  });
});
