import type { SentLetter } from "@clean-exit/shared";
import { describe, expect, it } from "vitest";
import { lastSent, letterDate, letterValues, mailtoLink } from "./model";

describe("letterDate", () => {
  it("writes the date out in full, whatever the device's time zone", () => {
    expect(letterDate("2027-02-06")).toBe("February 6, 2027");
    expect(letterDate("2026-12-31")).toBe("December 31, 2026");
  });
});

describe("letterValues", () => {
  it("dates the letter today and passes unknown details on as missing", () => {
    const values = letterValues(
      {
        renterName: "Test Renter",
        oldAddress: "1200 Example St",
        newAddress: null,
        moveOutDate: "2027-02-06",
        timeZone: "America/Chicago",
      },
      "2026-12-23",
    );
    expect(values).toEqual({
      letterDate: "December 23, 2026",
      renterName: "Test Renter",
      oldAddress: "1200 Example St",
      newAddress: null,
      moveOutDate: "February 6, 2027",
    });
  });
});

describe("mailtoLink", () => {
  it("encodes the subject and body, with spaces and line breaks a mail app reads", () => {
    expect(mailtoLink("Notice & keys", "Dear landlord,\n\nI'm leaving.")).toBe(
      "mailto:?subject=Notice%20%26%20keys&body=Dear%20landlord%2C%0A%0AI%27m%20leaving.",
    );
  });
});

describe("lastSent", () => {
  const sent = (id: string, kind: SentLetter["kind"], sentOn: string): SentLetter => ({
    id,
    kind,
    sentOn,
    body: "",
  });

  it("finds the latest letter of a kind, or nothing", () => {
    const letters = [
      sent("a", "notice", "2027-01-02"),
      sent("b", "notice", "2027-01-09"),
      sent("c", "utility_shutoff", "2027-01-20"),
    ];
    expect(lastSent(letters, "notice")?.id).toBe("b");
    expect(lastSent(letters, "forwarding_address")).toBeUndefined();
  });
});
