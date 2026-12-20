/** One sentence of the lease, with where it was found. */
export interface LeaseSentence {
  /** 1-based page number. */
  page: number;
  /** Position in the whole lease, used to show a match in context. */
  index: number;
  text: string;
}

// A sentence ends at . ! ? or ; followed by whitespace and a capital, digit or bracket.
const SENTENCE_END = /(?<=[.!?;])\s+(?=[A-Z0-9("])/;
// Very long runs (tables, all-caps blocks) are also split at line breaks.
const MAX_SENTENCE_CHARS = 400;

/** Splits each page's text into sentences, numbered across the whole lease. */
export function splitIntoSentences(pages: readonly string[]): LeaseSentence[] {
  const sentences: LeaseSentence[] = [];
  pages.forEach((pageText, i) => {
    for (const chunk of pageText.split(SENTENCE_END)) {
      const parts =
        chunk.length > MAX_SENTENCE_CHARS ? chunk.split(/\n+/) : [chunk.replace(/\n+/g, " ")];
      for (const part of parts) {
        const text = part.replace(/\s+/g, " ").trim();
        if (text.length >= 12) sentences.push({ page: i + 1, index: sentences.length, text });
      }
    }
  });
  return sentences;
}
