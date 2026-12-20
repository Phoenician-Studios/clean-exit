import type { getDocument as GetDocument } from "pdfjs-dist";

export type ExtractResult =
  { kind: "text"; pages: string[] } | { kind: "no_text"; pageCount: number };

/** Fewer letters than this across the whole file means it's a scan. */
const MIN_LETTERS = 50;

/**
 * Reads the text of a PDF with pdf.js. pdf.js parses the file in its own Web Worker,
 * so the screen stays responsive. The bytes never leave the device.
 */
export async function extractPdfText(
  data: Uint8Array,
  getDocument: typeof GetDocument,
): Promise<ExtractResult> {
  const task = getDocument({ data });
  try {
    const doc = await task.promise;
    const pages: string[] = [];
    for (let n = 1; n <= doc.numPages; n++) {
      const page = await doc.getPage(n);
      const content = await page.getTextContent();
      let text = "";
      for (const item of content.items) {
        if (!("str" in item)) continue;
        text += item.str + (item.hasEOL ? "\n" : " ");
      }
      pages.push(text);
      page.cleanup();
    }
    const letters = pages.join("").replace(/[^a-z]/gi, "").length;
    return letters < MIN_LETTERS
      ? { kind: "no_text", pageCount: doc.numPages }
      : { kind: "text", pages };
  } finally {
    await task.destroy();
  }
}
