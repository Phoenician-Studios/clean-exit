import { z } from "zod";
import { IsoDate } from "../plan/iso-date";
import { MoveStatus } from "./move";

/** A Move in a list: enough to pick one and open its Plan. */
export const MoveSummary = z.object({
  id: z.string(),
  movingDay: IsoDate,
  status: MoveStatus,
});
export type MoveSummary = z.infer<typeof MoveSummary>;

/** GET /moves: the signed-in Renter's Moves, the soonest Moving Day first. */
export const MovesResponse = z.object({ moves: z.array(MoveSummary) });
export type MovesResponse = z.infer<typeof MovesResponse>;
