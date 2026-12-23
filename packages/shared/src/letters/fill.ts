import type { LetterField, LetterTemplate } from "./template";

/** What the Renter sees in place of a field we don't know, for them to fill in. */
export const FIELD_PROMPTS: Record<LetterField, string> = {
  letterDate: "Today's date",
  renterName: "Your name",
  oldAddress: "Your current address",
  newAddress: "Your new address",
  moveOutDate: "Your move-out date",
  landlordName: "Your landlord's name",
  providerName: "Utility company",
  accountNumber: "Account number",
};

export type LetterValues = Partial<Record<LetterField, string | null>>;

const PLACEHOLDER = /\{\{(\w+)\}\}/g;

/**
 * Fills a template's text with what's known. A line that needs an optional field with no
 * value is left out; any other missing field becomes a [prompt] for the Renter to replace.
 */
export function fillText(
  text: string,
  values: LetterValues,
  optionalFields: readonly LetterField[] = [],
): string {
  const known = (field: string) => values[field as LetterField]?.trim() || null;
  return text
    .split("\n")
    .filter((line) => {
      const fields = [...line.matchAll(PLACEHOLDER)].map((m) => m[1] as LetterField);
      return !fields.some((f) => optionalFields.includes(f) && !known(f));
    })
    .map((line) =>
      line.replace(PLACEHOLDER, (_, field: string) => {
        const prompt = FIELD_PROMPTS[field as LetterField];
        return known(field) ?? `[${prompt ?? field}]`;
      }),
    )
    .join("\n")
    .replace(/\n{3,}/g, "\n\n");
}

/** A letter's subject and body, filled in for the Renter to edit. */
export function fillLetter(template: LetterTemplate, values: LetterValues) {
  return {
    subject: fillText(template.subject, values, template.optionalFields),
    body: fillText(template.body, values, template.optionalFields),
  };
}

// A prompt can't hold another "[", so a run of unclosed brackets is scanned once, not once per
// bracket.
const PROMPT = /\[([^[\]\n]+)\]/g;

/** The [prompts] still in a letter, so the screen can point them out before it's sent. */
export function unfilledPrompts(text: string): string[] {
  return [...new Set([...text.matchAll(PROMPT)].map((m) => m[1]!))];
}
