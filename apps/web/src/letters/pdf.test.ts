/// <reference types="node" />
import { inflateSync } from "node:zlib";
import { PDFArray, PDFDocument, PDFName, PDFRawStream } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { letterPdf } from "./pdf";

/** The lines of text drawn on each page, read back out of the PDF's content streams. */
async function textOnPages(bytes: Uint8Array): Promise<string[][]> {
  const doc = await PDFDocument.load(bytes);
  return doc.getPages().map((page) => {
    const contents = page.node.Contents();
    const refs = contents instanceof PDFArray ? contents.asArray() : contents ? [contents] : [];
    const content = refs
      .map((ref) => doc.context.lookup(ref))
      .filter((stream): stream is PDFRawStream => stream instanceof PDFRawStream)
      .map((stream) => {
        const flate = stream.dict.get(PDFName.of("Filter")) === PDFName.of("FlateDecode");
        return Buffer.from(flate ? inflateSync(stream.contents) : stream.contents).toString(
          "latin1",
        );
      })
      .join("\n");
    return [...content.matchAll(/<([0-9A-F]*)> Tj/g)].map((m) =>
      Buffer.from(m[1]!, "hex").toString("latin1"),
    );
  });
}

describe("letterPdf", () => {
  it("prints the letter as edited on US Letter paper", async () => {
    const text = "December 23, 2026\n\nDear Ms. Lopez,\n\nI'm moving out on February 6, 2027.";
    const bytes = await letterPdf(text, "Notice");
    const doc = await PDFDocument.load(bytes);

    expect(doc.getPages().map((p) => p.getSize())).toEqual([{ width: 612, height: 792 }]);
    expect(doc.getTitle()).toBe("Notice");
    expect(await textOnPages(bytes)).toEqual([
      ["December 23, 2026", "", "Dear Ms. Lopez,", "", "I'm moving out on February 6, 2027."],
    ]);
  });

  it("runs onto a second page for a long letter", async () => {
    const text = Array.from({ length: 60 }, (_, i) => `Paragraph ${i + 1}.`).join("\n");
    const pages = await textOnPages(await letterPdf(text, "Long"));
    expect(pages).toHaveLength(2);
    expect(pages.flat()).toEqual(text.split("\n"));
  });

  it("swaps characters the font can't print instead of failing", async () => {
    const pages = await textOnPages(await letterPdf("Thanks 🙂 José", "Thanks"));
    expect(pages).toEqual([["Thanks ? José"]]);
  });
});
