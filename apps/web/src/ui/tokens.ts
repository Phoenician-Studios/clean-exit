/**
 * Clean Exit's design tokens. Colours live here, in one place, so the contrast
 * test can check every pairing in both themes. themeCss() turns them into CSS
 * variables, and index.css maps those variables to Tailwind utilities
 * (bg-canvas, text-ink, border-line-strong and so on).
 *
 * The look is warm and bright: cream neutrals, a teal accent for actions, and
 * four spot colours (sky, violet, sun, coral) that give each Phase of a Move its
 * own colour and brighten icons and cards. Colour is never the only signal: a
 * Phase is always named in words, and status still has an icon and a label.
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
  // Spot colours. The plain name is a fill for on-<name> text or icons; the soft
  // shade is a background for ink text.
  "sky",
  "on-sky",
  "sky-soft",
  "violet",
  "on-violet",
  "violet-soft",
  "sun",
  "on-sun",
  "sun-soft",
  "coral",
  "on-coral",
  "coral-soft",
] as const;

export type ColorName = (typeof COLOR_NAMES)[number];
export type Theme = Record<ColorName, string>;
export type ThemeName = "light" | "dark";

export const THEMES: Record<ThemeName, Theme> = {
  light: {
    canvas: "#faf6f0",
    surface: "#ffffff",
    "surface-muted": "#f3ede4",
    ink: "#1f1b16",
    "ink-muted": "#5c544a",
    line: "#e8e0d4",
    "line-strong": "#857a6c",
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
    sky: "#1f6fd1",
    "on-sky": "#ffffff",
    "sky-soft": "#e3eefc",
    violet: "#6d4bd8",
    "on-violet": "#ffffff",
    "violet-soft": "#ece6fd",
    sun: "#f2a900",
    "on-sun": "#2a1d00",
    "sun-soft": "#fdf1d2",
    coral: "#c8325a",
    "on-coral": "#ffffff",
    "coral-soft": "#fce4ea",
  },
  dark: {
    canvas: "#14110e",
    surface: "#1d1915",
    "surface-muted": "#28231d",
    ink: "#efe9e1",
    "ink-muted": "#b3a99c",
    line: "#352f28",
    "line-strong": "#7f7568",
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
    sky: "#6aa8ff",
    "on-sky": "#0a1a33",
    "sky-soft": "#16263d",
    violet: "#a993ff",
    "on-violet": "#1a1036",
    "violet-soft": "#251d42",
    sun: "#f5c04a",
    "on-sun": "#2a1d00",
    "sun-soft": "#3a2c0e",
    coral: "#ff8aa3",
    "on-coral": "#3a0a16",
    "coral-soft": "#3d1822",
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
