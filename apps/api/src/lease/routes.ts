import { Hono } from "hono";
import { eq } from "drizzle-orm";
import type { BatchItem } from "drizzle-orm/batch";
import {
  SaveLeaseAnswersRequest,
  SavedLeaseAnswer,
  type LeaseAnswersResponse,
} from "@clean-exit/shared";
import { apiError } from "../api-error";
import type { SignedInEnv } from "../app-env";
import { requireRenter } from "../auth/session";
import { database, type Database } from "../db/client";
import { leaseAnswer, leaseTermsChange } from "../db/schema";
import { findOwnedMove } from "../moves/owned-move";
import { changedAnswers } from "./changed-answers";

async function savedAnswers(db: Database, moveId: string): Promise<LeaseAnswersResponse> {
  const rows = await db
    .select({
      question: leaseAnswer.question,
      notStated: leaseAnswer.notStated,
      value: leaseAnswer.value,
      answeredAt: leaseAnswer.answeredAt,
    })
    .from(leaseAnswer)
    .where(eq(leaseAnswer.moveId, moveId));
  // Parsed with the shared schema, so a row that no longer fits fails loudly instead of
  // reaching the screen.
  return { answers: rows.map((row) => SavedLeaseAnswer.parse(row)) };
}

/**
 * GET and PUT /moves/:moveId/lease. A PUT saves the answers it carries, leaves the other
 * questions alone, and records one terms-changed row listing the questions whose answers
 * actually changed, for the plan to react to.
 */
export const leaseRoutes = new Hono<SignedInEnv>()
  .get("/moves/:moveId/lease", requireRenter(), async (c) => {
    const db = database(c.env.DB);
    const owned = await findOwnedMove(db, c.req.param("moveId"), c.get("renterId"));
    if (!owned) return apiError(c, 404, "not_found");
    return c.json(await savedAnswers(db, owned.id));
  })
  .put("/moves/:moveId/lease", requireRenter(), async (c) => {
    const request = SaveLeaseAnswersRequest.safeParse(await c.req.json().catch(() => undefined));
    if (!request.success) return apiError(c, 400, "invalid_request");

    const db = database(c.env.DB);
    const owned = await findOwnedMove(db, c.req.param("moveId"), c.get("renterId"));
    if (!owned) return apiError(c, 404, "not_found");

    const stored = await db
      .select({
        question: leaseAnswer.question,
        notStated: leaseAnswer.notStated,
        value: leaseAnswer.value,
      })
      .from(leaseAnswer)
      .where(eq(leaseAnswer.moveId, owned.id));
    const changed = changedAnswers(stored, request.data.answers);

    const [first, ...rest] = changed;
    if (first) {
      const answeredAt = new Date().toISOString();
      const upsert = (answer: typeof first): BatchItem<"sqlite"> =>
        db
          .insert(leaseAnswer)
          .values({
            id: crypto.randomUUID(),
            moveId: owned.id,
            question: answer.question,
            notStated: answer.notStated,
            value: answer.value,
            answeredAt,
          })
          .onConflictDoUpdate({
            target: [leaseAnswer.moveId, leaseAnswer.question],
            set: { notStated: answer.notStated, value: answer.value, answeredAt },
          });
      // One batch, so the answers and the record of their change are saved together or not at all.
      await db.batch([
        upsert(first),
        ...rest.map(upsert),
        db.insert(leaseTermsChange).values({
          id: crypto.randomUUID(),
          moveId: owned.id,
          questions: changed.map((a) => a.question),
        }),
      ]);
    }
    return c.json(await savedAnswers(db, owned.id));
  });
