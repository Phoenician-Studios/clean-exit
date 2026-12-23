import { sql, type SQL } from "drizzle-orm";
import { text, type AnySQLiteColumn } from "drizzle-orm/sqlite-core";

/**
 * A CHECK expression that limits a text column to a fixed set of values, so the database
 * enforces the same enums the shared Zod schemas do. Values come from code, never from
 * a request, so inlining them is safe.
 */
export function oneOf(column: AnySQLiteColumn, values: readonly string[]): SQL {
  const list = values.map((v) => `'${v.replaceAll("'", "''")}'`).join(", ");
  return sql`${column} IN (${sql.raw(list)})`;
}

/** Null, or zero and up. For money in cents and counts. */
export function nonNegative(column: AnySQLiteColumn): SQL {
  return sql`${column} IS NULL OR ${column} >= 0`;
}

/** A two-letter, upper-case US state code. */
export function isStateCode(column: AnySQLiteColumn): SQL {
  return sql`${column} GLOB '[A-Z][A-Z]'`;
}

/** A calendar date stored as YYYY-MM-DD text. */
export function isIsoDate(column: AnySQLiteColumn): SQL {
  return sql`${column} GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]'`;
}

/** An instant the database sets on insert, as ISO 8601 text in UTC. */
export function setOnInsert(name = "created_at") {
  return text(name)
    .notNull()
    .default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`);
}

/** A Zod enum's values as the non-empty tuple Drizzle's text enums want. Zod enums are never empty. */
export function enumValues<T extends string>(zodEnum: { options: readonly T[] }): [T, ...T[]] {
  return zodEnum.options as [T, ...T[]];
}
