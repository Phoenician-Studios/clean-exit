import { check, index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { DepositCaseStatus } from "@clean-exit/shared";
import { enumValues, isIsoDate, nonNegative, oneOf } from "../columns";
import { move } from "./moves";

/** A Move-out Photo. The image is in R2 under r2Key; only the metadata is here. */
export const photo = sqliteTable(
  "photo",
  {
    id: text("id").primaryKey(),
    moveId: text("move_id")
      .notNull()
      .references(() => move.id, { onDelete: "cascade" }),
    room: text("room").notNull(),
    r2Key: text("r2_key").notNull().unique(),
    /** ISO 8601 instant in UTC, from the photo or the upload. */
    takenAt: text("taken_at").notNull(),
  },
  (t) => [index("photo_move_idx").on(t.moveId)],
);

/** Tracks one Deposit after move-out. dueBy comes from the state's deposit deadline. */
export const depositCase = sqliteTable(
  "deposit_case",
  {
    id: text("id").primaryKey(),
    moveId: text("move_id")
      .notNull()
      .unique()
      .references(() => move.id, { onDelete: "cascade" }),
    amountCents: integer("amount_cents"),
    movedOutOn: text("moved_out_on").notNull(),
    dueBy: text("due_by").notNull(),
    receivedCents: integer("received_cents"),
    receivedOn: text("received_on"),
    status: text("status", { enum: enumValues(DepositCaseStatus) })
      .notNull()
      .default("waiting"),
  },
  (t) => [
    check("deposit_case_status_check", oneOf(t.status, enumValues(DepositCaseStatus))),
    check("deposit_case_amount_check", nonNegative(t.amountCents)),
    check("deposit_case_received_check", nonNegative(t.receivedCents)),
    check("deposit_case_moved_out_check", isIsoDate(t.movedOutOn)),
    check("deposit_case_due_by_check", isIsoDate(t.dueBy)),
  ],
);
