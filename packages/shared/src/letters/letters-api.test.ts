import { describe, expect, it } from "vitest";
import { LETTER_BODY_MAX_LENGTH, MarkLetterSentRequest } from "./letters-api";

describe("MarkLetterSentRequest", () => {
  const sent = { kind: "notice", templateVersion: 1, body: "Dear landlord,", sentOn: "2027-01-05" };

  it("accepts a letter sent on a date", () => {
    expect(MarkLetterSentRequest.parse(sent)).toEqual(sent);
  });

  it("refuses an empty or overlong body, an unknown kind, a bad version and a bad date", () => {
    expect(MarkLetterSentRequest.safeParse({ ...sent, body: "  " }).success).toBe(false);
    expect(
      MarkLetterSentRequest.safeParse({ ...sent, body: "x".repeat(LETTER_BODY_MAX_LENGTH + 1) })
        .success,
    ).toBe(false);
    expect(MarkLetterSentRequest.safeParse({ ...sent, kind: "eviction" }).success).toBe(false);
    expect(MarkLetterSentRequest.safeParse({ ...sent, templateVersion: 0 }).success).toBe(false);
    expect(MarkLetterSentRequest.safeParse({ ...sent, templateVersion: 1.5 }).success).toBe(false);
    expect(
      MarkLetterSentRequest.safeParse({ kind: "notice", body: "Hi", sentOn: "2027-01-05" }).success,
    ).toBe(false);
    expect(MarkLetterSentRequest.safeParse({ ...sent, sentOn: "Jan 5" }).success).toBe(false);
  });
});
