import { describe, expect, it } from "vitest";
import { SavedLeaseAnswer, SaveLeaseAnswersRequest } from "./lease-api";

describe("SaveLeaseAnswersRequest", () => {
  it("accepts one answer or several", () => {
    const one = { answers: [{ question: "notice_days", notStated: false, value: 60 }] };
    expect(SaveLeaseAnswersRequest.parse(one)).toEqual(one);
    const two = {
      answers: [
        { question: "notice_days", notStated: false, value: 60 },
        { question: "walkthrough", notStated: true, value: null },
      ],
    };
    expect(SaveLeaseAnswersRequest.parse(two)).toEqual(two);
  });

  it("refuses the same question twice", () => {
    const twice = {
      answers: [
        { question: "deposit", notStated: false, value: 100000 },
        { question: "deposit", notStated: true, value: null },
      ],
    };
    expect(SaveLeaseAnswersRequest.safeParse(twice).success).toBe(false);
  });

  it("refuses an empty list and an answer of the wrong type", () => {
    expect(SaveLeaseAnswersRequest.safeParse({ answers: [] }).success).toBe(false);
    const wrongType = { answers: [{ question: "deposit", notStated: false, value: "a lot" }] };
    expect(SaveLeaseAnswersRequest.safeParse(wrongType).success).toBe(false);
  });
});

describe("SavedLeaseAnswer", () => {
  it("is an answer plus when it was given", () => {
    const saved = {
      question: "lease_end",
      notStated: false,
      value: "2027-05-31",
      answeredAt: "2027-03-01T12:00:00.000Z",
    };
    expect(SavedLeaseAnswer.parse(saved)).toEqual(saved);
  });
});
