/**
 * Lays a letter out on US Letter pages: one-inch margins, 11 point text, lines wrapped at word
 * boundaries and blank lines kept. Pure, so it's tested without building a PDF.
 */

export const PAGE = { width: 612, height: 792 } as const;
export const MARGIN = 72;
export const FONT_SIZE = 11;
export const LINE_HEIGHT = 15;

/** How wide a string is at FONT_SIZE, in points. */
export type Measure = (text: string) => number;

/** Wraps one paragraph to the width. A word longer than the line is split where it must be. */
export function wrapParagraph(paragraph: string, measure: Measure, maxWidth: number): string[] {
  if (paragraph.trim() === "") return [""];
  const lines: string[] = [];
  let line = "";
  for (const word of paragraph.split(/\s+/).filter(Boolean)) {
    const candidate = line ? `${line} ${word}` : word;
    if (measure(candidate) <= maxWidth) {
      line = candidate;
      continue;
    }
    if (line) lines.push(line);
    line = word;
    // Split a word that can't fit on a line of its own, such as a long URL.
    while (measure(line) > maxWidth && line.length > 1) {
      let cut = line.length - 1;
      while (cut > 1 && measure(line.slice(0, cut)) > maxWidth) cut--;
      lines.push(line.slice(0, cut));
      line = line.slice(cut);
    }
  }
  lines.push(line);
  return lines;
}

/** The letter's lines, page by page. */
export function layOutPages(text: string, measure: Measure): string[][] {
  const maxWidth = PAGE.width - 2 * MARGIN;
  const linesPerPage = Math.floor((PAGE.height - 2 * MARGIN) / LINE_HEIGHT);
  const lines = text
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .flatMap((paragraph) => wrapParagraph(paragraph, measure, maxWidth));
  const pages: string[][] = [];
  for (let i = 0; i < lines.length; i += linesPerPage) pages.push(lines.slice(i, i + linesPerPage));
  return pages.length ? pages : [[]];
}
