import { check, index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { ChannelKind } from "@clean-exit/shared";
import { enumValues, oneOf, setOnInsert } from "../columns";

// The four tables Better Auth manages (CE-32), in the shape its Drizzle adapter expects:
// Better Auth's "user" model is named renter here, and its timestamps are epoch
// milliseconds. Everything Clean Exit adds sits after the Better Auth columns.

export const renter = sqliteTable("renter", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: integer("email_verified", { mode: "boolean" }).notNull().default(false),
  image: text("image"),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
  /** IANA time zone, e.g. America/Chicago. Reminders fire in the Renter's local time. */
  timeZone: text("time_zone").notNull().default("America/Chicago"),
  /** Local hours, HH:MM, when no Reminder is sent. Null means none. */
  quietFrom: text("quiet_from"),
  quietUntil: text("quiet_until"),
});

export const session = sqliteTable(
  "session",
  {
    id: text("id").primaryKey(),
    token: text("token").notNull().unique(),
    renterId: text("renter_id")
      .notNull()
      .references(() => renter.id, { onDelete: "cascade" }),
    expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
  },
  (t) => [index("session_renter_idx").on(t.renterId)],
);

export const account = sqliteTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    renterId: text("renter_id")
      .notNull()
      .references(() => renter.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: integer("access_token_expires_at", { mode: "timestamp_ms" }),
    refreshTokenExpiresAt: integer("refresh_token_expires_at", { mode: "timestamp_ms" }),
    scope: text("scope"),
    password: text("password"),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
  },
  (t) => [index("account_renter_idx").on(t.renterId)],
);

export const verification = sqliteTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
});

/** Where a Renter's Reminders go: an email address or a push subscription. */
export const reminderChannel = sqliteTable(
  "reminder_channel",
  {
    id: text("id").primaryKey(),
    renterId: text("renter_id")
      .notNull()
      .references(() => renter.id, { onDelete: "cascade" }),
    kind: text("kind", { enum: enumValues(ChannelKind) }).notNull(),
    /** Email address, or the push service URL. */
    endpoint: text("endpoint").notNull(),
    /** Push subscription keys as JSON; null for email. */
    keys: text("keys", { mode: "json" }),
    createdAt: setOnInsert(),
  },
  (t) => [
    check("reminder_channel_kind_check", oneOf(t.kind, enumValues(ChannelKind))),
    index("reminder_channel_renter_idx").on(t.renterId),
  ],
);
