import { describe, expect, it } from "vitest";
import { layOutPages, MARGIN, PAGE, wrapParagraph } from "./pdf-layout";

// Every character is 10 points wide, so widths are easy to reason about.
const measure = (s: string) => s.length * 10;

describe("wrapParagraph", () => {
  it("wraps at word boundaries without losing words", () => {
    expect(wrapParagraph("one two three four", measure, 90)).toEqual(["one two", "three", "four"]);
  });

  it("keeps a blank line as a blank line", () => {
    expect(wrapParagraph("   ", measure, 90)).toEqual([""]);
  });

  it("splits a word too long for any line", () => {
    expect(wrapParagraph("abcdefghijkl", measure, 50)).toEqual(["abcde", "fghij", "kl"]);
  });
});

describe("layOutPages", () => {
  const perLine = (PAGE.width - 2 * MARGIN) / 10;

  it("keeps line breaks and blank lines, whatever the line endings", () => {
    expect(layOutPages("Dear Ana,\r\n\r\nThanks.", measure)).toEqual([
      ["Dear Ana,", "", "Thanks."],
    ]);
  });

  it("starts a new page when one fills up", () => {
    const pages = layOutPages(
      Array.from({ length: 50 }, (_, i) => `Line ${i}`).join("\n"),
      measure,
    );
    expect(pages.map((p) => p.length)).toEqual([43, 7]);
    expect(pages[1]![0]).toBe("Line 43");
  });

  it("wraps a long line to the width inside the margins", () => {
    const [page] = layOutPages("word ".repeat(30).trim(), measure);
    expect(page!.every((line) => line.length <= perLine)).toBe(true);
    expect(page!.join(" ").split(" ")).toHaveLength(30);
  });

  it("gives one empty page for an empty letter", () => {
    expect(layOutPages("", measure)).toEqual([[""]]);
  });
});
