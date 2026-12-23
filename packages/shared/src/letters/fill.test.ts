import { describe, expect, it } from "vitest";
import { fillLetter, fillText, unfilledPrompts, type LetterValues } from "./fill";
import { LETTER_TEMPLATES } from "./templates";

const ALL: LetterValues = {
  letterDate: "December 23, 2026",
  renterName: "Test Renter",
  oldAddress: "1200 Example St, Apt 4B, Austin, TX 78701",
  newAddress: "800 Sample Ave, Dallas, TX 75201",
  moveOutDate: "February 6, 2027",
};

const template = (kind: string) => LETTER_TEMPLATES.find((t) => t.kind === kind)!;

describe("fillText", () => {
  it("fills known fields and prompts for the rest", () => {
    expect(fillText("Dear {{landlordName}}, I'm {{renterName}}.", { renterName: "Ana" })).toBe(
      "Dear [Your landlord's name], I'm Ana.",
    );
  });

  it("treats blank values as missing", () => {
    expect(fillText("{{renterName}}", { renterName: "  " })).toBe("[Your name]");
    expect(fillText("{{renterName}}", { renterName: null })).toBe("[Your name]");
  });

  it("leaves out a line whose optional field has no value, without leaving a gap", () => {
    const text = "Hello\n\nSend it to {{newAddress}}\n\nThanks";
    expect(fillText(text, {}, ["newAddress"])).toBe("Hello\n\nThanks");
    expect(fillText(text, { newAddress: "Here" }, ["newAddress"])).toBe(
      "Hello\n\nSend it to Here\n\nThanks",
    );
  });
});

describe("fillLetter", () => {
  it("fills the Notice with every known detail", () => {
    const { subject, body } = fillLetter(template("notice"), ALL);
    expect(subject).toBe("Notice that I'm moving out of 1200 Example St, Apt 4B, Austin, TX 78701");
    expect(body).toContain(
      "I will move out of 1200 Example St, Apt 4B, Austin, TX 78701 on February 6, 2027.",
    );
    expect(body).toContain("to my new address: 800 Sample Ave, Dallas, TX 75201");
    expect(body.startsWith("December 23, 2026\n")).toBe(true);
    expect(body.endsWith("Sincerely,\nTest Renter")).toBe(true);
    expect(unfilledPrompts(body)).toEqual(["Your landlord's name"]);
  });

  it("drops the Notice's new-address line when the New Home isn't known", () => {
    const { body } = fillLetter(template("notice"), { ...ALL, newAddress: null });
    expect(body).not.toContain("new address");
    expect(body).not.toContain("\n\n\n");
  });

  it("fills the utility letter, prompting for the company and account", () => {
    const { body } = fillLetter(template("utility_shutoff"), ALL);
    expect(body).toContain("at the end of the day on February 6, 2027");
    expect(body).toContain("send the final bill to 800 Sample Ave, Dallas, TX 75201.");
    expect(unfilledPrompts(body)).toEqual(["Utility company", "Account number"]);
    expect(
      fillLetter(template("utility_shutoff"), { ...ALL, newAddress: null }).body,
    ).not.toContain("final bill");
  });

  it("keeps asking for the new address in the forwarding letter, since that's its point", () => {
    const { body } = fillLetter(template("forwarding_address"), { ...ALL, newAddress: null });
    expect(unfilledPrompts(body)).toEqual(["Your landlord's name", "Your new address"]);
  });

  it("prompts for everything when nothing is known", () => {
    for (const t of LETTER_TEMPLATES) {
      expect(fillLetter(t, {}).body).not.toMatch(/\{\{/);
    }
  });
});

describe("unfilledPrompts", () => {
  it("lists each prompt once, and nothing once they're filled", () => {
    expect(unfilledPrompts("[A] and [B], then [A]")).toEqual(["A", "B"]);
    expect(unfilledPrompts("All done.")).toEqual([]);
  });

  it("takes the innermost prompt when brackets are left unclosed", () => {
    expect(unfilledPrompts("[[Your name] and [ [Account number]")).toEqual([
      "Your name",
      "Account number",
    ]);
    expect(unfilledPrompts("[".repeat(20_000))).toEqual([]);
  });
});
