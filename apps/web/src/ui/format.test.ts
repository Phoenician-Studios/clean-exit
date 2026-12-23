import { describe, expect, it } from "vitest";
import { centsToDollarsText, parseDollars } from "./format";

describe("centsToDollarsText", () => {
  it("writes whole dollars without cents, and keeps cents when there are some", () => {
    expect(centsToDollarsText(150000)).toBe("1,500");
    expect(centsToDollarsText(125050)).toBe("1,250.50");
    expect(centsToDollarsText(0)).toBe("0");
  });

  it("reads back as the same amount", () => {
    for (const cents of [0, 99, 150000, 125050]) {
      expect(parseDollars(centsToDollarsText(cents))).toBe(cents);
    }
  });
});
