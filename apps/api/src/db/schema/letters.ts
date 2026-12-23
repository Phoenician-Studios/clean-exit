import { sql } from "drizzle-orm";
import { check, index, integer, primaryKey, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { LetterKind } from "@clean-exit/shared";
import { enumValues, isIsoDate, oneOf, setOnInsert } from "../columns";
import { move } from "./moves";

/**
 * Letter wording, loaded from packages/shared/seeds/letter-templates.sql. Each change adds a
 * row with a higher version; the API serves the highest version of each kind.
 */
export const letterTemplate = sqliteTable(
  "letter_template",
  {
    kind: text("kind", { enum: enumValues(LetterKind) }).notNull(),
    version: integer("version").notNull(),
    title: text("title").notNull(),
    subject: text("subject").notNull(),
    body: text("body").notNull(),
    /** The fields whose line is left out when unknown, as a JSON array. */
    optionalFields: text("optional_fields", { mode: "json" }).notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.kind, t.version] }),
    check("letter_template_kind_check", oneOf(t.kind, enumValues(LetterKind))),
    check("letter_template_optional_fields_check", sql`json_valid(${t.optionalFields})`),
  ],
);

/** A letter the Renter marked as sent, exactly as they sent it. The body is theirs: never log it. */
export const letter = sqliteTable(
  "letter",
  {
    id: text("id").primaryKey(),
    moveId: text("move_id")
      .notNull()
      .references(() => move.id, { onDelete: "cascade" }),
    kind: text("kind", { enum: enumValues(LetterKind) }).notNull(),
    templateVersion: integer("template_version").notNull(),
    body: text("body").notNull(),
    sentOn: text("sent_on").notNull(),
    createdAt: setOnInsert(),
  },
  (t) => [
    index("letter_move_idx").on(t.moveId),
    check("letter_kind_check", oneOf(t.kind, enumValues(LetterKind))),
    check("letter_sent_on_check", isIsoDate(t.sentOn)),
  ],
);
