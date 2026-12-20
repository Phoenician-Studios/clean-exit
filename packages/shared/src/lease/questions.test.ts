import { describe, expect, it } from "vitest";
import { LeaseAnswer, LeaseQuestionKey } from "./answers";
import { LEASE_QUESTIONS, LeaseQuestionDefinition } from "./questions";

describe("LEASE_QUESTIONS", () => {
  it("matches its schema", () => {
    for (const q of LEASE_QUESTIONS) {
      expect(() => LeaseQuestionDefinition.parse(q)).not.toThrow();
    }
  });

  it("asks each question exactly once", () => {
    expect(LEASE_QUESTIONS.map((q) => q.key)).toEqual(LeaseQuestionKey.options);
  });

  it("gives options to every choice and checklist question, and only to them", () => {
    for (const q of LEASE_QUESTIONS) {
      const needsOptions = q.answerType === "choice" || q.answerType === "checklist";
      expect("options" in q, q.key).toBe(needsOptions);
    }
  });

  it("uses lowercase finder keywords", () => {
    for (const q of LEASE_QUESTIONS) {
      for (const k of q.finderKeywords) expect(k).toBe(k.toLowerCase());
    }
  });
});

describe("LeaseAnswer", () => {
  it("accepts an answered question", () => {
    expect(
      LeaseAnswer.parse({ question: "notice_days", notStated: false, value: 60 }),
    ).toMatchObject({ value: 60 });
  });

  it("accepts a not-stated answer with a null value", () => {
    expect(() =>
      LeaseAnswer.parse({ question: "deposit", notStated: true, value: null }),
    ).not.toThrow();
  });

  it("rejects a value of the wrong type for its question", () => {
    expect(() =>
      LeaseAnswer.parse({ question: "lease_end", notStated: false, value: 60 }),
    ).toThrow();
  });

  it("rejects a value on a not-stated answer", () => {
    expect(() =>
      LeaseAnswer.parse({ question: "notice_days", notStated: true, value: 30 }),
    ).toThrow();
  });
});
