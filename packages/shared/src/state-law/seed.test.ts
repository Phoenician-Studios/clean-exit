/// <reference types="node" />
import { DatabaseSync } from "node:sqlite";
import { describe, expect, it } from "vitest";
import type { StateFact } from "./fact";
import { STATE_FACTS } from "./facts";
import { STATE_FACT_TABLE, toSeedSql } from "./seed";

// The shape CE-13's migration is expected to create. If the migration differs, this test
// and the seed change with it.
const TABLE = `CREATE TABLE ${STATE_FACT_TABLE} (
  state TEXT NOT NULL,
  key TEXT NOT NULL,
  value TEXT NOT NULL CHECK (json_valid(value)),
  summary TEXT NOT NULL,
  citation TEXT NOT NULL,
  statute_url TEXT NOT NULL,
  effective_date TEXT NOT NULL,
  version INTEGER NOT NULL,
  checked_on TEXT,
  PRIMARY KEY (state, key, version)
)`;

function load(sql: string): DatabaseSync {
  const db = new DatabaseSync(":memory:");
  db.exec(TABLE);
  db.exec(sql);
  return db;
}

describe("toSeedSql", () => {
  it("matches the committed seed file", async () => {
    // Rebuild the file with: pnpm --filter @clean-exit/shared exec vitest run -u src/state-law
    await expect(toSeedSql(STATE_FACTS)).toMatchFileSnapshot("../../seeds/state-facts.sql");
  });

  it("loads every fact, and loading twice adds nothing", () => {
    const sql = toSeedSql(STATE_FACTS);
    const db = load(sql);
    db.exec(sql);
    const rows = db.prepare(`SELECT * FROM ${STATE_FACT_TABLE} ORDER BY key`).all();
    expect(rows).toHaveLength(STATE_FACTS.length);
  });

  it("round-trips values, nulls and quotes", () => {
    const fact: StateFact = {
      state: "TX",
      key: "deposit_return_days",
      value: { days: 30 },
      summary: "Your landlord's deadline isn't negotiable.",
      citation: "Tex. Prop. Code § 92.103(a)",
      statuteUrl: "https://statutes.capitol.texas.gov/Docs/PR/htm/PR.92.htm#92.103",
      effectiveDate: "1996-01-01",
      version: 1,
      checkedOn: null,
    };
    const row = load(toSeedSql([fact]))
      .prepare(`SELECT value, summary, citation, checked_on FROM ${STATE_FACT_TABLE}`)
      .get();
    expect(row).toEqual({
      value: '{"days":30}',
      summary: fact.summary,
      citation: fact.citation,
      checked_on: null,
    });
  });

  it("returns nothing for no facts", () => {
    expect(toSeedSql([])).toBe("");
  });
});
