/**
 * Clean Exit's design tokens. Colours live here, in one place, so the contrast
 * test can check every pairing in both themes. themeCss() turns them into CSS
 * variables, and index.css maps those variables to Tailwind utilities
 * (bg-canvas, text-ink, border-line-strong and so on).
 *
 * The look is calm and plain: warm neutrals, one teal accent, and colour used
 * only for meaning (success, warning, danger), never as the only signal.
 */

export const COLOR_NAMES = [
  "canvas", // page background
  "surface", // cards, inputs, dialogs
  "surface-muted", // quiet panels, hover
  "ink", // body text
  "ink-muted", // secondary text: why lines, hints, dates
  "line", // dividers and card edges (decorative)
  "line-strong", // edges of inputs and secondary buttons (must reach 3:1)
  "accent", // primary actions and links
  "on-accent", // text on accent
  "accent-soft", // selected and info backgrounds
  "success",
  "success-soft",
  "warning",
  "warning-soft",
  "danger",
  "on-danger",
  "danger-soft",
  "focus", // keyboard focus outline
  "highlight", // matched words in the lease finder
] as const;

export type ColorName = (typeof COLOR_NAMES)[number];
export type Theme = Record<ColorName, string>;
export type ThemeName = "light" | "dark";

export const THEMES: Record<ThemeName, Theme> = {
  light: {
    canvas: "#f6f7f5",
    surface: "#ffffff",
    "surface-muted": "#edf0ed",
    ink: "#1b2420",
    "ink-muted": "#4d5a54",
    line: "#dde3df",
    "line-strong": "#77857e",
    accent: "#0d6b5b",
    "on-accent": "#ffffff",
    "accent-soft": "#dcefe8",
    success: "#1d6b3c",
    "success-soft": "#e1f3e7",
    warning: "#7a4a00",
    "warning-soft": "#fcf0d6",
    danger: "#b02a20",
    "on-danger": "#ffffff",
    "danger-soft": "#fbe6e3",
    focus: "#2456c4",
    highlight: "#fde68a",
  },
  dark: {
    canvas: "#101513",
    surface: "#18201d",
    "surface-muted": "#222b27",
    ink: "#e5ebe8",
    "ink-muted": "#a5b2ac",
    line: "#2e3a35",
    "line-strong": "#71817a",
    accent: "#5cc6ae",
    "on-accent": "#0a1f1a",
    "accent-soft": "#16372f",
    success: "#72d39c",
    "success-soft": "#143021",
    warning: "#f0c36a",
    "warning-soft": "#342a12",
    danger: "#ff8b80",
    "on-danger": "#2a0b08",
    "danger-soft": "#3a1915",
    focus: "#8db5ff",
    highlight: "#5e4f12",
  },
};

function declarations(theme: Theme, scheme: ThemeName): string {
  const vars = COLOR_NAMES.map((name) => `--ce-${name}: ${theme[name]};`).join(" ");
  return `${vars} color-scheme: ${scheme};`;
}

/**
 * The CSS that sets the colour variables. The light theme is the default, the
 * dark theme follows the device setting, and data-theme="light" or "dark" on
 * any element forces one theme for that element and everything inside it.
 */
export function themeCss(themes: Record<ThemeName, Theme> = THEMES): string {
  return [
    `:root, [data-theme="light"] { ${declarations(themes.light, "light")} }`,
    `@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) { ${declarations(themes.dark, "dark")} } }`,
    `[data-theme="dark"] { ${declarations(themes.dark, "dark")} }`,
  ].join("\n");
}
