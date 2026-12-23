import { z } from "zod";

/** How a Reminder reaches the Renter. */
export const ChannelKind = z.enum(["email", "push"]);
export type ChannelKind = z.infer<typeof ChannelKind>;

export const ReminderStatus = z.enum(["scheduled", "sent", "failed", "dismissed"]);
export type ReminderStatus = z.infer<typeof ReminderStatus>;
