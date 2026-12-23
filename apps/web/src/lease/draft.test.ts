import { describe, expect, it } from "vitest";
import { LEASE_QUESTIONS, type LeaseQuestionKey } from "@clean-exit/shared";
import {
  CLEARED_MESSAGE,
  collectAnswers,
  currentDrafts,
  draftFrom,
  EMPTY_DRAFT,
  toAnswer,
  type Draft,
} from "./draft";

const ANSWERED_AT = "2027-02-01T15:00:00.000Z";
const question = (key: LeaseQuestionKey) => LEASE_QUESTIONS.find((q) => q.key === key)!;
const draft = (overrides: Partial<Draft>): Draft => ({ ...EMPTY_DRAFT, ...overrides });
const answer = (key: LeaseQuestionKey, overrides: Partial<Draft>) =>
  toAnswer(question(key), draft(overrides));

describe("toAnswer", () => {
  it("answers 'not stated' whatever else was typed", () => {
    expect(answer("deposit", { notStated: true, text: "abc" })).toEqual({
      kind: "answer",
      answer: { question: "deposit", notStated: true, value: null },
    });
  });

  it("won't empty a question that already has a saved answer", () => {
    expect(toAnswer(question("deposit"), draft({ text: " " }), true)).toEqual({
      kind: "invalid",
      message: CLEARED_MESSAGE,
    });
  });

  it("leaves a question with nothing entered unanswered", () => {
    for (const q of LEASE_QUESTIONS) {
      expect(toAnswer(q, EMPTY_DRAFT)).toEqual({ kind: "blank" });
    }
    expect(answer("notice_days", { text: "   " })).toEqual({ kind: "blank" });
  });

  it("reads a lease end date, including one in the past", () => {
    expect(answer("lease_end", { text: "2027-05-31" })).toMatchObject({
      answer: { value: "2027-05-31" },
    });
    expect(answer("lease_end", { text: "2020-01-31" })).toMatchObject({
      answer: { value: "2020-01-31" },
    });
    expect(answer("lease_end", { text: "2027-02-30" }).kind).toBe("invalid");
  });

  it("reads notice days as a whole number from 0 to 365", () => {
    expect(answer("notice_days", { text: " 30 " })).toMatchObject({ answer: { value: 30 } });
    expect(answer("notice_days", { text: "0" })).toMatchObject({ answer: { value: 0 } });
    for (const text of ["366", "30.5", "-1", "thirty"]) {
      expect(answer("notice_days", { text })).toEqual({
        kind: "invalid",
        message: "Enter a whole number of days, from 0 to 365.",
      });
    }
  });

  it("reads a deposit in dollars and stores cents", () => {
    expect(answer("deposit", { text: "$1,250.50" })).toMatchObject({
      answer: { value: 125050 },
    });
    expect(answer("deposit", { text: "a lot" }).kind).toBe("invalid");
  });

  it("reads a picked option and yes or no", () => {
    expect(answer("notice_method", { choice: "certified_mail" })).toMatchObject({
      answer: { value: "certified_mail" },
    });
    expect(answer("walkthrough", { choice: "no" })).toMatchObject({ answer: { value: false } });
    expect(answer("walkthrough", { choice: "yes" })).toMatchObject({ answer: { value: true } });
  });

  it("reads the cleaning checklist, keeping the note only with Something else", () => {
    expect(answer("cleaning_rules", { none: true, checks: ["repaint"] })).toMatchObject({
      answer: { value: { rules: [] } },
    });
    expect(answer("cleaning_rules", { checks: ["repaint"], note: "Ignored" })).toMatchObject({
      answer: { value: { rules: ["repaint"] } },
    });
    expect(answer("cleaning_rules", { checks: ["other"], note: " Oven " })).toMatchObject({
      answer: { value: { rules: ["other"], note: "Oven" } },
    });
    expect(answer("cleaning_rules", { checks: ["other"], note: "x".repeat(501) }).kind).toBe(
      "invalid",
    );
  });
});

describe("draftFrom", () => {
  it("starts empty for a question with no saved answer", () => {
    expect(draftFrom(undefined)).toEqual(EMPTY_DRAFT);
  });

  it("shows each kind of saved answer as it was entered", () => {
    expect(
      draftFrom({ question: "deposit", notStated: false, value: 125000, answeredAt: ANSWERED_AT })
        .text,
    ).toBe("1,250");
    expect(
      draftFrom({ question: "notice_days", notStated: false, value: 30, answeredAt: ANSWERED_AT })
        .text,
    ).toBe("30");
    expect(
      draftFrom({
        question: "walkthrough",
        notStated: false,
        value: false,
        answeredAt: ANSWERED_AT,
      }).choice,
    ).toBe("no");
    expect(
      draftFrom({
        question: "cleaning_rules",
        notStated: false,
        value: { rules: [] },
        answeredAt: ANSWERED_AT,
      }),
    ).toMatchObject({ none: true, checks: [] });
    expect(
      draftFrom({ question: "lease_end", notStated: true, value: null, answeredAt: ANSWERED_AT }),
    ).toEqual({ ...EMPTY_DRAFT, notStated: true });
  });

  it("round-trips through toAnswer", () => {
    const saved = {
      question: "cleaning_rules" as const,
      notStated: false as const,
      value: { rules: ["carpet_cleaning" as const, "other" as const], note: "Blinds" },
      answeredAt: ANSWERED_AT,
    };
    expect(toAnswer(question("cleaning_rules"), draftFrom(saved))).toEqual({
      kind: "answer",
      answer: { question: "cleaning_rules", notStated: false, value: saved.value },
    });
  });
});

describe("currentDrafts", () => {
  it("shows an edit where there is one and the saved answer everywhere else", () => {
    const drafts = currentDrafts(
      LEASE_QUESTIONS,
      [
        { question: "notice_days", notStated: false, value: 45, answeredAt: ANSWERED_AT },
        { question: "deposit", notStated: false, value: 100000, answeredAt: ANSWERED_AT },
      ],
      { deposit: draft({ text: "900" }) },
    );
    expect(drafts.notice_days.text).toBe("45");
    expect(drafts.deposit.text).toBe("900");
    expect(drafts.walkthrough).toEqual(EMPTY_DRAFT);
  });
});

describe("collectAnswers", () => {
  const drafts = Object.fromEntries(LEASE_QUESTIONS.map((q) => [q.key, EMPTY_DRAFT])) as Record<
    LeaseQuestionKey,
    Draft
  >;

  it("returns the answered questions and skips blank ones", () => {
    const result = collectAnswers(
      LEASE_QUESTIONS,
      {
        ...drafts,
        notice_days: draft({ text: "60" }),
        walkthrough: draft({ notStated: true }),
      },
      new Set(),
    );
    expect(result).toEqual({
      ok: true,
      answers: [
        { question: "notice_days", notStated: false, value: 60 },
        { question: "walkthrough", notStated: true, value: null },
      ],
    });
  });

  it("returns an error for every invalid answer and nothing to save", () => {
    const result = collectAnswers(
      LEASE_QUESTIONS,
      {
        ...drafts,
        notice_days: draft({ text: "60" }),
        deposit: draft({ text: "lots" }),
        lease_end: draft({ text: "soon" }),
      },
      new Set(),
    );
    expect(result).toEqual({
      ok: false,
      errors: {
        lease_end: "Enter a date, like 05/31/2027.",
        deposit: "Enter an amount in dollars, like 1,250.",
      },
    });
  });

  it("refuses to save over a saved answer the Renter emptied", () => {
    const result = collectAnswers(
      LEASE_QUESTIONS,
      { ...drafts, notice_days: draft({ text: "60" }) },
      new Set(["notice_days", "deposit"] as const),
    );
    expect(result).toEqual({ ok: false, errors: { deposit: CLEARED_MESSAGE } });
  });
});
