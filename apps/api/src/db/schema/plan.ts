import { sql } from "drizzle-orm";
import { check, index, integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";
import {
  ChannelKind,
  ReminderStatus,
  TaskAnchor,
  TaskOrigin,
  TaskStatus,
} from "@clean-exit/shared";
import { enumValues, isIsoDate, nonNegative, oneOf, setOnInsert } from "../columns";
import { move } from "./moves";

/**
 * A Task stores its anchor and offset as well as its date, so moving an anchor date
 * reschedules exactly the Tasks tied to it.
 */
export const task = sqliteTable(
  "task",
  {
    id: text("id").primaryKey(),
    moveId: text("move_id")
      .notNull()
      .references(() => move.id, { onDelete: "cascade" }),
    /** The Core or Library template it came from; null for a Custom Task. */
    templateId: text("template_id"),
    origin: text("origin", { enum: enumValues(TaskOrigin) }).notNull(),
    title: text("title").notNull(),
    why: text("why").notNull(),
    howTo: text("how_to").notNull(),
    anchor: text("anchor", { enum: enumValues(TaskAnchor) }).notNull(),
    offsetDays: integer("offset_days").notNull(),
    dueDate: text("due_date").notNull(),
    /** Where the date came from (lease answer, move fact, state rule), as JSON. */
    dateSource: text("date_source", { mode: "json" }).notNull(),
    optional: integer("optional", { mode: "boolean" }).notNull().default(false),
    status: text("status", { enum: enumValues(TaskStatus) })
      .notNull()
      .default("open"),
    /** The date the Renter snoozed it to. Snoozing also moves due_date there. */
    snoozedUntil: text("snoozed_until"),
    /** Why the Renter skipped it, if they said. What the Renter wrote: never log it. */
    skipReason: text("skip_reason"),
    /** True once the Renter has changed it, so a plan update never overwrites it. */
    editedByRenter: integer("edited_by_renter", { mode: "boolean" }).notNull().default(false),
    createdAt: setOnInsert(),
  },
  (t) => [
    check("task_origin_check", oneOf(t.origin, enumValues(TaskOrigin))),
    check("task_anchor_check", oneOf(t.anchor, enumValues(TaskAnchor))),
    check("task_status_check", oneOf(t.status, enumValues(TaskStatus))),
    check("task_due_date_check", isIsoDate(t.dueDate)),
    check(
      "task_template_check",
      sql`(${t.origin} = 'custom' AND ${t.templateId} IS NULL) OR (${t.origin} <> 'custom' AND ${t.templateId} IS NOT NULL)`,
    ),
    index("task_move_due_idx").on(t.moveId, t.dueDate),
    // A template's Task appears at most once in a Plan. Custom Tasks have no template, and
    // SQLite lets any number of rows share a null.
    uniqueIndex("task_move_template_idx").on(t.moveId, t.templateId),
  ],
);

/** A Reminder about a Task, or about Moving Day itself when it has no Task. */
export const reminder = sqliteTable(
  "reminder",
  {
    id: text("id").primaryKey(),
    moveId: text("move_id")
      .notNull()
      .references(() => move.id, { onDelete: "cascade" }),
    taskId: text("task_id").references(() => task.id, { onDelete: "cascade" }),
    /** ISO 8601 instant in UTC, already adjusted for the Renter's time zone. */
    fireAt: text("fire_at").notNull(),
    channel: text("channel", { enum: enumValues(ChannelKind) }).notNull(),
    status: text("status", { enum: enumValues(ReminderStatus) })
      .notNull()
      .default("scheduled"),
    attempts: integer("attempts").notNull().default(0),
    lastError: text("last_error"),
    createdAt: setOnInsert(),
  },
  (t) => [
    check("reminder_channel_check", oneOf(t.channel, enumValues(ChannelKind))),
    check("reminder_status_check", oneOf(t.status, enumValues(ReminderStatus))),
    check("reminder_attempts_check", nonNegative(t.attempts)),
    index("reminder_due_idx").on(t.status, t.fireAt),
  ],
);
