import type { LetterTemplate } from "./template";

/** The table the seed writes to. Migration 0004 creates it with these columns. */
export const LETTER_TEMPLATE_TABLE = "letter_template";

const quote = (value: string) => `'${value.replaceAll("'", "''")}'`;

function row(t: LetterTemplate): string {
  return `(${[
    quote(t.kind),
    String(t.version),
    quote(t.title),
    quote(t.subject),
    quote(t.body),
    quote(JSON.stringify(t.optionalFields)),
  ].join(", ")})`;
}

/**
 * SQL that loads the letter templates. Replacing on (kind, version) means it can run again
 * after a template changes without duplicating rows.
 */
export function toLetterSeedSql(templates: readonly LetterTemplate[]): string {
  if (templates.length === 0) return "";
  return [
    "-- Generated from packages/shared/src/letters by seed.test.ts. Don't edit by hand.",
    `INSERT OR REPLACE INTO ${LETTER_TEMPLATE_TABLE} (kind, version, title, subject, body, optional_fields) VALUES`,
    `${templates.map(row).join(",\n")};`,
    "",
  ].join("\n");
}
