import { LEASE_QUESTIONS } from "@clean-exit/shared";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { PDFDocument, rgb, StandardFonts } from "pdf-lib";
import { afterEach, describe, expect, it, vi } from "vitest";
import { extractPdfText } from "./extract";
import { findAnswers, rankForQuestion, scoreSentence } from "./rank";
import { SAMPLE_LEASES } from "./sample-leases";
import { splitIntoSentences } from "./sentences";

/** Lays paragraphs out as a text PDF, wrapping lines and starting new pages as needed. */
async function textPdf(paragraphs: string[]): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const size = 10;
  const maxWidth = 500;
  let page = doc.addPage([612, 792]);
  let y = 740;
  for (const paragraph of paragraphs) {
    let line = "";
    const lines: string[] = [];
    for (const word of paragraph.split(" ")) {
      const next = line ? `${line} ${word}` : word;
      if (font.widthOfTextAtSize(next, size) > maxWidth) {
        lines.push(line);
        line = word;
      } else line = next;
    }
    lines.push(line);
    for (const l of [...lines, ""]) {
      if (y < 60) {
        page = doc.addPage([612, 792]);
        y = 740;
      }
      page.drawText(l, { x: 56, y, size, font });
      y -= 14;
    }
  }
  return doc.save();
}

/** A PDF with only shapes on it, like a scanned page. */
async function scannedPdf(): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const page = doc.addPage([612, 792]);
  page.drawRectangle({ x: 50, y: 50, width: 500, height: 700, color: rgb(0.9, 0.9, 0.9) });
  return doc.save();
}

async function readLease(paragraphs: string[]) {
  const result = await extractPdfText(await textPdf(paragraphs), getDocument);
  if (result.kind !== "text") throw new Error("expected text");
  return splitIntoSentences(result.pages);
}

afterEach(() => vi.restoreAllMocks());

describe("scoreSentence", () => {
  it("matches whole words with endings and counts each keyword once", () => {
    const { score, highlights } = scoreSentence("The inspection and a second inspection.", [
      "inspect",
      "walk-through",
    ]);
    expect(score).toBe(1);
    expect(highlights).toHaveLength(2);
  });

  it("weights phrases by their word count and adds a bonus for an answer-shaped value", () => {
    expect(scoreSentence("A security deposit is held.", ["security deposit"]).score).toBe(2);
    expect(scoreSentence("A deposit of $500.", ["deposit"], /\$\s?\d/).score).toBe(3);
    expect(scoreSentence("No keywords here, $500.", ["deposit"], /\$\s?\d/).score).toBe(0);
  });

  it("matches 'walk-through' written with a space", () => {
    expect(scoreSentence("Schedule a walk through with us.", ["walk-through"]).score).toBe(2);
  });
});

describe("rankForQuestion", () => {
  it("skips headings and shows a repeated clause once", () => {
    const clause = "You must give us at least 60 days' written notice before you move out.";
    const sentences = splitIntoSentences([`NOTICE TO VACATE. ${clause}`, clause]);
    const matches = rankForQuestion(sentences, "notice_days");
    expect(matches.map((m) => m.sentence.text)).toEqual([clause]);
  });

  it("keeps a short clause that holds the answer", () => {
    const sentences = splitIntoSentences([
      "Security deposit: $1,200.00. Rent is due on the first.",
    ]);
    const [best] = rankForQuestion(sentences, "deposit");
    expect(best?.sentence.text).toBe("Security deposit: $1,200.00.");
  });
});

describe("splitIntoSentences", () => {
  it("numbers sentences across pages and keeps their page", () => {
    const s = splitIntoSentences([
      "First sentence here. Second sentence here.",
      "Third one on page two.",
    ]);
    expect(s.map((x) => [x.page, x.index])).toEqual([
      [1, 0],
      [1, 1],
      [2, 2],
    ]);
  });
});

describe("sample leases", () => {
  for (const lease of SAMPLE_LEASES) {
    it(`finds the answer in the top three for at least 5 of 6 questions: ${lease.name}`, async () => {
      const sentences = await readLease(lease.paragraphs);
      const matches = findAnswers(sentences);
      const missed: string[] = [];
      let found = 0;
      for (const q of LEASE_QUESTIONS) {
        const expected = lease.answers[q.key];
        if (expected === "") {
          // This lease doesn't answer the question; nothing to find.
          found++;
          continue;
        }
        const hit = matches[q.key].some((m) => m.sentence.text.includes(expected));
        if (hit) found++;
        else missed.push(q.key);
      }
      expect(found, `missed: ${missed.join(", ")}`).toBeGreaterThanOrEqual(5);
    });
  }

  it("ranks the best sentence first for the notice period in the legal lease", async () => {
    const legal = SAMPLE_LEASES.find((l) => l.name === "dense legal lease")!;
    const [best] = rankForQuestion(await readLease(legal.paragraphs), "notice_days");
    expect(best?.sentence.text).toContain("forty-five (45) days");
  });
});

describe("extractPdfText", () => {
  it("says a scanned PDF has no text", async () => {
    expect(await extractPdfText(await scannedPdf(), getDocument)).toEqual({
      kind: "no_text",
      pageCount: 1,
    });
  });

  it("reads a 20-page lease and ranks it in well under 3 seconds, without any network call", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const base = SAMPLE_LEASES.flatMap((l) => l.paragraphs);
    // About 20 pages: the three samples repeated.
    const paragraphs = Array.from({ length: 11 }, () => base).flat();
    const pdf = await textPdf(paragraphs);

    const start = performance.now();
    const result = await extractPdfText(pdf, getDocument);
    if (result.kind !== "text") throw new Error("expected text");
    const matches = findAnswers(splitIntoSentences(result.pages));
    const ms = performance.now() - start;

    expect(result.pages.length).toBeGreaterThanOrEqual(18);
    expect(matches.deposit.length).toBe(3);
    expect(ms).toBeLessThan(3000);
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
