import { Hono } from "hono";
import { asc, eq } from "drizzle-orm";
import type { MovesResponse } from "@clean-exit/shared";
import type { SignedInEnv } from "../app-env";
import { requireRenter } from "../auth/session";
import { database } from "../db/client";
import { move } from "../db/schema";

/** GET /moves: the caller's Moves, soonest Moving Day first. Move setup (CE-33) adds the rest. */
export const moveRoutes = new Hono<SignedInEnv>().use(requireRenter()).get("/", async (c) => {
  const moves = await database(c.env.DB)
    .select({ id: move.id, movingDay: move.movingDay, status: move.status })
    .from(move)
    .where(eq(move.renterId, c.get("renterId")))
    .orderBy(asc(move.movingDay));
  const body: MovesResponse = { moves };
  return c.json(body);
});
