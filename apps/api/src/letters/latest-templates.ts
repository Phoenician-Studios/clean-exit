import { LetterTemplate } from "@clean-exit/shared";

/**
 * The highest version of each kind of letter template, as the shared schema describes it.
 * Rows that no longer fit the schema fail loudly rather than reaching the screen.
 */
export function latestTemplates(rows: readonly unknown[]): LetterTemplate[] {
  const latest = new Map<string, LetterTemplate>();
  for (const row of rows) {
    const template = LetterTemplate.parse(row);
    const current = latest.get(template.kind);
    if (!current || template.version > current.version) latest.set(template.kind, template);
  }
  return [...latest.values()].sort((a, b) => a.kind.localeCompare(b.kind));
}
