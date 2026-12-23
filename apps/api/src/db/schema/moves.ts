import { sql } from "drizzle-orm";
import { check, index, integer, real, sqliteTable, text, unique } from "drizzle-orm/sqlite-core";
import { HomeRole, LeaseQuestionKey, MoveStatus } from "@clean-exit/shared";
import { enumValues, isIsoDate, isStateCode, nonNegative, oneOf, setOnInsert } from "../columns";
import { renter } from "./accounts";

export const move = sqliteTable(
  "move",
  {
    id: text("id").primaryKey(),
    renterId: text("renter_id")
      .notNull()
      .references(() => renter.id, { onDelete: "cascade" }),
    movingDay: text("moving_day").notNull(),
    /** The day the keys go back, if it differs from Moving Day. */
    moveOut: text("move_out"),
    status: text("status", { enum: enumValues(MoveStatus) })
      .notNull()
      .default("planning"),
    hasPets: integer("has_pets", { mode: "boolean" }).notNull().default(false),
    distanceOver100Miles: integer("distance_over_100_miles", { mode: "boolean" })
      .notNull()
      .default(false),
    budgetCents: integer("budget_cents"),
    createdAt: setOnInsert(),
  },
  (t) => [
    check("move_status_check", oneOf(t.status, enumValues(MoveStatus))),
    check("move_moving_day_check", isIsoDate(t.movingDay)),
    check("move_budget_check", nonNegative(t.budgetCents)),
    index("move_renter_idx").on(t.renterId),
  ],
);

/** The Old Home and the New Home of a Move. The state drives which State Facts apply. */
export const home = sqliteTable(
  "home",
  {
    id: text("id").primaryKey(),
    moveId: text("move_id")
      .notNull()
      .references(() => move.id, { onDelete: "cascade" }),
    role: text("role", { enum: enumValues(HomeRole) }).notNull(),
    address: text("address").notNull(),
    lat: real("lat"),
    lng: real("lng"),
    state: text("state").notNull(),
  },
  (t) => [
    check("home_role_check", oneOf(t.role, enumValues(HomeRole))),
    check("home_state_check", isStateCode(t.state)),
    unique("home_move_role_unique").on(t.moveId, t.role),
  ],
);

/**
 * One row per Lease Question, so each answer can be edited, marked "not stated" and
 * audited on its own. value is the answer as JSON, null when not stated.
 */
export const leaseAnswer = sqliteTable(
  "lease_answer",
  {
    id: text("id").primaryKey(),
    moveId: text("move_id")
      .notNull()
      .references(() => move.id, { onDelete: "cascade" }),
    question: text("question", { enum: enumValues(LeaseQuestionKey) }).notNull(),
    value: text("value", { mode: "json" }),
    notStated: integer("not_stated", { mode: "boolean" }).notNull().default(false),
    answeredAt: setOnInsert("answered_at"),
  },
  (t) => [
    check("lease_answer_question_check", oneOf(t.question, enumValues(LeaseQuestionKey))),
    check(
      "lease_answer_value_check",
      sql`(${t.notStated} = 1 AND ${t.value} IS NULL) OR (${t.notStated} = 0 AND ${t.value} IS NOT NULL)`,
    ),
    unique("lease_answer_move_question_unique").on(t.moveId, t.question),
  ],
);

/**
 * A record that a Move's lease terms changed: one row per save that changed any Lease
 * Answers, listing the questions it changed. Keeping the plan in step (CE-42) reads the
 * rows it hasn't applied yet and sets applied_at once it has.
 */
export const leaseTermsChange = sqliteTable(
  "lease_terms_change",
  {
    id: text("id").primaryKey(),
    moveId: text("move_id")
      .notNull()
      .references(() => move.id, { onDelete: "cascade" }),
    /** The question keys that changed, as a JSON array. */
    questions: text("questions", { mode: "json" }).$type<LeaseQuestionKey[]>().notNull(),
    changedAt: setOnInsert("changed_at"),
    appliedAt: text("applied_at"),
  },
  (t) => [index("lease_terms_change_pending_idx").on(t.moveId, t.appliedAt)],
);
