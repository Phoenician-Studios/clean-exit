import { z } from "zod";

/** Where a Move stands: before Moving Day, after it, and once the Deposit is settled. */
export const MoveStatus = z.enum(["planning", "moved", "closed"]);
export type MoveStatus = z.infer<typeof MoveStatus>;

/** Which of a Move's two homes a row describes: the Old Home or the New Home. */
export const HomeRole = z.enum(["old", "new"]);
export type HomeRole = z.infer<typeof HomeRole>;
