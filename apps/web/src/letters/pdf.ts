import { FONT_SIZE, layOutPages, LINE_HEIGHT, MARGIN, PAGE } from "./pdf-layout";

/**
 * The letter as a PDF on US Letter paper, exactly as the Renter edited it. pdf-lib loads only
 * when a PDF is asked for, so it isn't part of the screen's first download.
 */
export async function letterPdf(text: string, title: string): Promise<Uint8Array> {
  const { PDFDocument, StandardFonts, rgb } = await import("pdf-lib");
  const doc = await PDFDocument.create();
  doc.setTitle(title);
  const font = await doc.embedFont(StandardFonts.Helvetica);

  // The built-in font covers Western European text. Anything else, such as an emoji, would
  // stop the PDF from building, so it's replaced rather than dropped silently.
  const printable = [...text]
    .map((char) => {
      if (char === "\n") return char;
      try {
        font.encodeText(char);
        return char;
      } catch {
        return "?";
      }
    })
    .join("");

  for (const lines of layOutPages(printable, (s) => font.widthOfTextAtSize(s, FONT_SIZE))) {
    const page = doc.addPage([PAGE.width, PAGE.height]);
    lines.forEach((line, i) => {
      page.drawText(line, {
        x: MARGIN,
        y: PAGE.height - MARGIN - FONT_SIZE - i * LINE_HEIGHT,
        size: FONT_SIZE,
        font,
        color: rgb(0, 0, 0),
      });
    });
  }
  return doc.save();
}
