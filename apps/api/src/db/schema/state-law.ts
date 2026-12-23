import { sql } from "drizzle-orm";
import { check, integer, primaryKey, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { StateFactKey } from "@clean-exit/shared";
import { enumValues, isIsoDate, isStateCode, oneOf } from "../columns";

/**
 * State Facts, loaded from packages/shared/seeds/state-facts.sql. Each change to a fact
 * adds a row with a higher version, so a letter can say which version it relied on.
 */
export const stateFact = sqliteTable(
  "state_fact",
  {
    state: text("state").notNull(),
    key: text("key", { enum: enumValues(StateFactKey) }).notNull(),
    value: text("value", { mode: "json" }).notNull(),
    summary: text("summary").notNull(),
    citation: text("citation").notNull(),
    statuteUrl: text("statute_url").notNull(),
    effectiveDate: text("effective_date").notNull(),
    version: integer("version").notNull(),
    checkedOn: text("checked_on"),
  },
  (t) => [
    primaryKey({ columns: [t.state, t.key, t.version] }),
    check("state_fact_state_check", isStateCode(t.state)),
    check("state_fact_key_check", oneOf(t.key, enumValues(StateFactKey))),
    check("state_fact_value_check", sql`json_valid(${t.value})`),
    check("state_fact_effective_date_check", isIsoDate(t.effectiveDate)),
  ],
);
