import { describe, expect, it } from "vitest";
import { AA_NON_TEXT, AA_TEXT, contrastRatio, luminance } from "./contrast";
import { COLOR_NAMES, THEMES, themeCss, type ColorName, type ThemeName } from "./tokens";

describe("contrastRatio", () => {
  it("is 21 for black on white and 1 for a colour on itself", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 5);
    expect(contrastRatio("#777777", "#777777")).toBe(1);
  });

  it("doesn't depend on the order of the colours", () => {
    expect(contrastRatio("#0d6b5b", "#ffffff")).toBe(contrastRatio("#ffffff", "#0d6b5b"));
  });

  it("rejects colours that aren't #rrggbb", () => {
    expect(() => luminance("teal")).toThrow();
    expect(() => luminance("#fff")).toThrow();
  });
});

// Every foreground and background the components put together.
const TEXT_PAIRS: [ColorName, ColorName][] = [
  ["ink", "canvas"],
  ["ink", "surface"],
  ["ink", "surface-muted"],
  ["ink", "accent-soft"],
  ["ink", "highlight"],
  ["ink-muted", "canvas"],
  ["ink-muted", "surface"],
  ["ink-muted", "surface-muted"],
  ["accent", "canvas"],
  ["accent", "surface"],
  ["on-accent", "accent"],
  ["on-danger", "danger"],
  ["success", "success-soft"],
  ["success", "surface"],
  ["warning", "warning-soft"],
  ["danger", "danger-soft"],
  ["danger", "surface"],
  ["danger", "canvas"],
  ["on-sky", "sky"],
  ["on-violet", "violet"],
  ["on-sun", "sun"],
  ["on-coral", "coral"],
  ["ink", "sky-soft"],
  ["ink", "violet-soft"],
  ["ink", "sun-soft"],
  ["ink", "coral-soft"],
];

const NON_TEXT_PAIRS: [ColorName, ColorName][] = [
  ["line-strong", "surface"],
  ["line-strong", "canvas"],
  ["focus", "canvas"],
  ["focus", "surface"],
  ["accent", "surface"],
  ["canvas", "ink"], // focus outline on the toast, which uses ink as its background
];

describe.each(["light", "dark"] as ThemeName[])("%s theme", (name) => {
  const theme = THEMES[name];

  it.each(TEXT_PAIRS)("%s on %s meets AA for text", (fg, bg) => {
    expect(contrastRatio(theme[fg], theme[bg])).toBeGreaterThanOrEqual(AA_TEXT);
  });

  it.each(NON_TEXT_PAIRS)("%s on %s meets AA for controls", (fg, bg) => {
    expect(contrastRatio(theme[fg], theme[bg])).toBeGreaterThanOrEqual(AA_NON_TEXT);
  });
});

describe("themeCss", () => {
  const css = themeCss();

  it("sets every colour variable for both themes", () => {
    for (const color of COLOR_NAMES) {
      expect(css).toContain(`--ce-${color}: ${THEMES.light[color]};`);
      expect(css).toContain(`--ce-${color}: ${THEMES.dark[color]};`);
    }
  });

  it("follows the device's dark setting unless light is forced", () => {
    expect(css).toContain('@media (prefers-color-scheme: dark) { :root:not([data-theme="light"])');
    expect(css).toContain('[data-theme="dark"] {');
  });
});
