import type { StateFact } from "./fact";

/** The table the seed writes to. CE-13's migration creates it with these columns. */
export const STATE_FACT_TABLE = "state_fact";

const COLUMNS = [
  "state",
  "key",
  "value",
  "summary",
  "citation",
  "statute_url",
  "effective_date",
  "version",
  "checked_on",
] as const;

function sqlLiteral(value: string | number | null): string {
  if (value === null) return "NULL";
  if (typeof value === "number") return String(value);
  return `'${value.replaceAll("'", "''")}'`;
}

function row(fact: StateFact): string {
  const values = [
    fact.state,
    fact.key,
    JSON.stringify(fact.value),
    fact.summary,
    fact.citation,
    fact.statuteUrl,
    fact.effectiveDate,
    fact.version,
    fact.checkedOn,
  ];
  return `(${values.map(sqlLiteral).join(", ")})`;
}

/**
 * SQL that loads State Facts into the database. Replacing on (state, key, version) means
 * the seed can run again after a fact changes without duplicating rows. Values are stored
 * as JSON text, as ADR 0007 describes for D1.
 */
export function toSeedSql(facts: readonly StateFact[]): string {
  if (facts.length === 0) return "";
  return [
    "-- Generated from packages/shared/src/state-law by seed.test.ts. Don't edit by hand.",
    `INSERT OR REPLACE INTO ${STATE_FACT_TABLE} (${COLUMNS.join(", ")}) VALUES`,
    `${facts.map(row).join(",\n")};`,
    "",
  ].join("\n");
}
