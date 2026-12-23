import { drizzle } from "drizzle-orm/d1";
import * as schema from "./schema";

/** A typed Drizzle client over the Worker's D1 binding. Cheap to create per request. */
export function database(d1: D1Database) {
  return drizzle(d1, { schema });
}

export type Database = ReturnType<typeof database>;
