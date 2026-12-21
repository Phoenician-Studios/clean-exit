/**
 * Tones: the accent and the four spot colours, for things that carry a colour of
 * their own, such as a Phase or a card's icon. Each tone has a solid look (a fill
 * with on-<tone> text), a soft look (a tint with ink text) and a bare fill for
 * decorative marks such as dots and bars, and the contrast
 * test checks both pairings. The class names are written out in full so Tailwind
 * finds them.
 */
export type Tone = "accent" | "sky" | "violet" | "sun" | "coral";

export const TONES: readonly Tone[] = ["accent", "sky", "violet", "sun", "coral"];

export const TONE_CLASSES: Record<Tone, { solid: string; soft: string; fill: string }> = {
  accent: { solid: "bg-accent text-on-accent", soft: "bg-accent-soft text-ink", fill: "bg-accent" },
  sky: { solid: "bg-sky text-on-sky", soft: "bg-sky-soft text-ink", fill: "bg-sky" },
  violet: { solid: "bg-violet text-on-violet", soft: "bg-violet-soft text-ink", fill: "bg-violet" },
  sun: { solid: "bg-sun text-on-sun", soft: "bg-sun-soft text-ink", fill: "bg-sun" },
  coral: { solid: "bg-coral text-on-coral", soft: "bg-coral-soft text-ink", fill: "bg-coral" },
};
