import { LEASE_QUESTIONS, type LeaseQuestionKey } from "@clean-exit/shared";
import type { LeaseSentence } from "./sentences";

export interface Highlight {
  start: number;
  end: number;
}

export interface LeaseMatch {
  sentence: LeaseSentence;
  score: number;
  /** Character ranges of matched keywords, for highlighting. */
  highlights: Highlight[];
}

/**
 * The kind of value each answer looks like. A sentence that contains one is more
 * likely to hold the answer than one that only mentions the topic.
 */
const VALUE_PATTERNS: Partial<Record<LeaseQuestionKey, RegExp>> = {
  lease_end:
    /\b(?:\d{1,2}[/-]\d{1,2}[/-]\d{2,4}|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.? \d{1,2},? \d{4})\b/i,
  notice_days: /\b\d{1,3}\)?\s*(?:calendar\s+)?days?\b/i,
  deposit: /\$\s?\d/,
};
const VALUE_BONUS = 2;
/**
 * Shorter than this is a heading, which names a topic but never holds the answer,
 * unless it contains an answer-shaped value, like "Security deposit: $1,200.00."
 */
const MIN_WORDS = 6;

function escape(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function keywordPattern(keyword: string): RegExp {
  // Whole words, but allow plural and -ing/-ed endings: "inspect" matches "inspection".
  return new RegExp(`\\b${escape(keyword).replace(/[\s-]+/g, "[\\s-]+")}\\w*`, "gi");
}

/** Scores one sentence: each distinct keyword found counts by its word count. */
export function scoreSentence(
  text: string,
  keywords: readonly string[],
  valuePattern?: RegExp,
): { score: number; highlights: Highlight[] } {
  let score = 0;
  const highlights: Highlight[] = [];
  for (const keyword of keywords) {
    let found = false;
    for (const m of text.matchAll(keywordPattern(keyword))) {
      found = true;
      highlights.push({ start: m.index, end: m.index + m[0].length });
    }
    if (found) score += keyword.split(/[\s-]+/).length;
  }
  if (score > 0 && valuePattern?.test(text)) score += VALUE_BONUS;
  return { score, highlights: mergeRanges(highlights) };
}

function mergeRanges(ranges: Highlight[]): Highlight[] {
  const sorted = [...ranges].sort((a, b) => a.start - b.start);
  const merged: Highlight[] = [];
  for (const r of sorted) {
    const last = merged.at(-1);
    if (last && r.start <= last.end) last.end = Math.max(last.end, r.end);
    else merged.push({ ...r });
  }
  return merged;
}

/**
 * The best sentences for one Lease Question, highest score first. Headings are skipped
 * and ties go to the shorter sentence, since long boilerplate mentions everything.
 */
export function rankForQuestion(
  sentences: readonly LeaseSentence[],
  key: LeaseQuestionKey,
  limit = 3,
): LeaseMatch[] {
  const question = LEASE_QUESTIONS.find((q) => q.key === key);
  if (!question) return [];
  const ranked = sentences
    .filter(
      (s) => s.text.split(" ").length >= MIN_WORDS || (VALUE_PATTERNS[key]?.test(s.text) ?? false),
    )
    .map((sentence) => ({
      sentence,
      ...scoreSentence(sentence.text, question.finderKeywords, VALUE_PATTERNS[key]),
    }))
    .filter((m) => m.score > 0)
    .sort((a, b) => b.score - a.score || a.sentence.text.length - b.sentence.text.length);

  // A clause repeated across pages is shown once.
  const seen = new Set<string>();
  const top: LeaseMatch[] = [];
  for (const m of ranked) {
    if (seen.has(m.sentence.text)) continue;
    seen.add(m.sentence.text);
    top.push(m);
    if (top.length === limit) break;
  }
  return top;
}

/** Top matches for every Lease Question. */
export function findAnswers(
  sentences: readonly LeaseSentence[],
): Record<LeaseQuestionKey, LeaseMatch[]> {
  return Object.fromEntries(
    LEASE_QUESTIONS.map((q) => [q.key, rankForQuestion(sentences, q.key)]),
  ) as Record<LeaseQuestionKey, LeaseMatch[]>;
}
