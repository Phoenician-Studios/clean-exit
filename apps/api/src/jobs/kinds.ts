import { createRegistry } from "./registry";

/**
 * Every job kind the cron run knows about. Add a kind by writing its definition with
 * defineJob next to the feature it belongs to and listing it here. Reminders (CE-45) are
 * the first.
 */
export const jobRegistry = createRegistry([]);
