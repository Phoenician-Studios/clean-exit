/// <reference types="node" />
import { DatabaseSync } from "node:sqlite";
import { describe, expect, it } from "vitest";
import { LETTER_TEMPLATE_TABLE, toLetterSeedSql } from "./seed";
import { LETTER_TEMPLATES } from "./templates";

// The shape migration 0004 creates. If the migration changes, this test and the seed change with it.
const TABLE = `CREATE TABLE ${LETTER_TEMPLATE_TABLE} (
  kind TEXT NOT NULL,
  version INTEGER NOT NULL,
  title TEXT NOT NULL,
  subject TEXT NOT NULL,
  body TEXT NOT NULL,
  optional_fields TEXT NOT NULL CHECK (json_valid(optional_fields)),
  PRIMARY KEY (kind, version)
)`;

function load(sql: string): DatabaseSync {
  const db = new DatabaseSync(":memory:");
  db.exec(TABLE);
  db.exec(sql);
  return db;
}

describe("toLetterSeedSql", () => {
  it("matches the committed seed file", async () => {
    // Rebuild the file with: pnpm --filter @clean-exit/shared exec vitest run -u src/letters
    await expect(toLetterSeedSql(LETTER_TEMPLATES)).toMatchFileSnapshot(
      "../../seeds/letter-templates.sql",
    );
  });

  it("loads every template with its wording intact, and loading twice adds nothing", () => {
    const sql = toLetterSeedSql(LETTER_TEMPLATES);
    const db = load(sql);
    db.exec(sql);
    const rows = db
      .prepare(`SELECT kind, body, optional_fields FROM ${LETTER_TEMPLATE_TABLE} ORDER BY kind`)
      .all() as { kind: string; body: string; optional_fields: string }[];
    expect(rows).toHaveLength(LETTER_TEMPLATES.length);
    const notice = rows.find((r) => r.kind === "notice")!;
    expect(notice.body).toBe(LETTER_TEMPLATES.find((t) => t.kind === "notice")!.body);
    expect(JSON.parse(notice.optional_fields)).toEqual(["newAddress"]);
  });

  it("returns nothing for no templates", () => {
    expect(toLetterSeedSql([])).toBe("");
  });
});
