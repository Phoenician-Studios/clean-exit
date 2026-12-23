import { and, eq } from "drizzle-orm";
import type { Database } from "../db/client";
import { move, renter } from "../db/schema";

/**
 * The Move with this id, and its Renter's time zone, if it belongs to this Renter. Routes
 * answer 404 when it doesn't, the same as for a Move that doesn't exist, so ids can't be probed.
 */
export function findOwnedMove(db: Database, moveId: string, renterId: string) {
  return db
    .select({
      id: move.id,
      movingDay: move.movingDay,
      moveOut: move.moveOut,
      timeZone: renter.timeZone,
    })
    .from(move)
    .innerJoin(renter, eq(renter.id, move.renterId))
    .where(and(eq(move.id, moveId), eq(move.renterId, renterId)))
    .get();
}
