import { Hono } from "hono";
import { eq } from "drizzle-orm";
import { DepositSummary, type DepositResponse } from "@clean-exit/shared";
import { apiError } from "../api-error";
import type { SignedInEnv } from "../app-env";
import { requireRenter } from "../auth/session";
import { database } from "../db/client";
import { depositCase } from "../db/schema";
import { findOwnedMove } from "../moves/owned-move";

/** GET /moves/:moveId/deposit: where the Move's Deposit stands, or null before it's tracked. */
export const depositRoutes = new Hono<SignedInEnv>().get(
  "/moves/:moveId/deposit",
  requireRenter(),
  async (c) => {
    const db = database(c.env.DB);
    const owned = await findOwnedMove(db, c.req.param("moveId"), c.get("renterId"));
    if (!owned) return apiError(c, 404, "not_found");

    const row = await db
      .select({
        amountCents: depositCase.amountCents,
        movedOutOn: depositCase.movedOutOn,
        dueBy: depositCase.dueBy,
        receivedCents: depositCase.receivedCents,
        receivedOn: depositCase.receivedOn,
        status: depositCase.status,
      })
      .from(depositCase)
      .where(eq(depositCase.moveId, owned.id))
      .get();
    // Parsed with the shared schema, so a row that no longer fits fails loudly.
    const body: DepositResponse = { deposit: row ? DepositSummary.parse(row) : null };
    return c.json(body);
  },
);
