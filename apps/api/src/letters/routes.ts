import { Hono } from "hono";
import { and, desc, eq, inArray } from "drizzle-orm";
import {
  LETTER_TASK,
  localDate,
  MarkLetterSentRequest,
  type LetterDetails,
  type LettersResponse,
  type MarkLetterSentResponse,
} from "@clean-exit/shared";
import { apiError } from "../api-error";
import type { SignedInEnv } from "../app-env";
import { requireRenter } from "../auth/session";
import { database, type Database } from "../db/client";
import { home, letter, letterTemplate, renter, task } from "../db/schema";
import { findOwnedMove } from "../moves/owned-move";
import { latestTemplates } from "./latest-templates";

type OwnedMove = NonNullable<Awaited<ReturnType<typeof findOwnedMove>>>;

async function letterDetails(
  db: Database,
  owned: OwnedMove,
  renterId: string,
): Promise<LetterDetails> {
  const [person, homes] = await Promise.all([
    db.select({ name: renter.name }).from(renter).where(eq(renter.id, renterId)).get(),
    db
      .select({ role: home.role, address: home.address })
      .from(home)
      .where(eq(home.moveId, owned.id)),
  ]);
  const address = (role: "old" | "new") => homes.find((h) => h.role === role)?.address ?? null;
  return {
    renterName: person?.name || null,
    oldAddress: address("old"),
    newAddress: address("new"),
    moveOutDate: owned.moveOut ?? owned.movingDay,
    timeZone: owned.timeZone,
  };
}

/**
 * GET /moves/:moveId/letters gives the templates, the Move's details to fill them with and the
 * letters already sent. POST /moves/:moveId/letters records a letter as sent and checks off
 * the Task it belongs to, if that Task is still open.
 */
export const letterRoutes = new Hono<SignedInEnv>()
  .get("/moves/:moveId/letters", requireRenter(), async (c) => {
    const db = database(c.env.DB);
    const renterId = c.get("renterId");
    const owned = await findOwnedMove(db, c.req.param("moveId"), renterId);
    if (!owned) return apiError(c, 404, "not_found");

    const [templates, details, sent] = await Promise.all([
      db.select().from(letterTemplate),
      letterDetails(db, owned, renterId),
      db
        .select({ id: letter.id, kind: letter.kind, body: letter.body, sentOn: letter.sentOn })
        .from(letter)
        .where(eq(letter.moveId, owned.id))
        .orderBy(desc(letter.sentOn), desc(letter.createdAt)),
    ]);
    const body: LettersResponse = { templates: latestTemplates(templates), details, sent };
    return c.json(body);
  })
  .post("/moves/:moveId/letters", requireRenter(), async (c) => {
    const request = MarkLetterSentRequest.safeParse(await c.req.json().catch(() => undefined));
    if (!request.success) return apiError(c, 400, "invalid_request");

    const db = database(c.env.DB);
    const owned = await findOwnedMove(db, c.req.param("moveId"), c.get("renterId"));
    if (!owned) return apiError(c, 404, "not_found");
    const { kind, templateVersion, body, sentOn } = request.data;
    if (sentOn > localDate(new Date(), owned.timeZone)) return apiError(c, 422, "sent_in_future");

    // The letter records the version the Renter wrote from, even if a newer one has loaded since.
    const template = await db
      .select({ version: letterTemplate.version })
      .from(letterTemplate)
      .where(and(eq(letterTemplate.kind, kind), eq(letterTemplate.version, templateVersion)))
      .get();
    if (!template) return apiError(c, 422, "no_template");

    const id = crypto.randomUUID();
    const [, completed] = await db.batch([
      db
        .insert(letter)
        .values({ id, moveId: owned.id, kind, templateVersion: template.version, body, sentOn }),
      db
        .update(task)
        .set({ status: "done", skipReason: null })
        .where(
          and(
            eq(task.moveId, owned.id),
            eq(task.templateId, LETTER_TASK[kind]),
            inArray(task.status, ["open", "snoozed"]),
          ),
        )
        .returning({ id: task.id }),
    ]);
    const response: MarkLetterSentResponse = {
      letter: { id, kind, body, sentOn },
      completedTaskId: completed[0]?.id ?? null,
    };
    return c.json(response, 201);
  });
