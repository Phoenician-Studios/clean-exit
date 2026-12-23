import { describe, expect, it } from "vitest";
import { changedAnswers, type StoredAnswer } from "../src/lease/changed-answers";

const stored: StoredAnswer[] = [
  { question: "notice_days", notStated: false, value: 60 },
  {
    question: "cleaning_rules",
    notStated: false,
    value: { rules: ["carpet_cleaning"], note: "x" },
  },
  { question: "walkthrough", notStated: true, value: null },
];

describe("changedAnswers", () => {
  it("keeps an answer whose value changed", () => {
    const incoming = [{ question: "notice_days", notStated: false, value: 30 }] as const;
    expect(changedAnswers(stored, incoming)).toEqual(incoming);
  });

  it("drops an answer saved exactly as it was", () => {
    expect(
      changedAnswers(stored, [
        { question: "notice_days", notStated: false, value: 60 },
        { question: "walkthrough", notStated: true, value: null },
      ]),
    ).toEqual([]);
  });

  it("treats an object answer with its keys in another order as unchanged", () => {
    expect(
      changedAnswers(stored, [
        {
          question: "cleaning_rules",
          notStated: false,
          value: { note: "x", rules: ["carpet_cleaning"] },
        },
      ]),
    ).toEqual([]);
  });

  it("counts switching to or from not stated as a change", () => {
    const toNotStated = [{ question: "notice_days", notStated: true, value: null }] as const;
    const fromNotStated = [{ question: "walkthrough", notStated: false, value: true }] as const;
    expect(changedAnswers(stored, toNotStated)).toEqual(toNotStated);
    expect(changedAnswers(stored, fromNotStated)).toEqual(fromNotStated);
  });

  it("counts a question answered for the first time as a change", () => {
    const first = [{ question: "deposit", notStated: false, value: 120000 }] as const;
    expect(changedAnswers(stored, first)).toEqual(first);
    expect(changedAnswers([], first)).toEqual(first);
  });
});
