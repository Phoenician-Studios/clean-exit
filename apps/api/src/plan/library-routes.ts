import { Hono } from "hono";
import { eq } from "drizzle-orm";
import {
  AddTaskRequest,
  anchorDates,
  LIBRARY_TASKS,
  localDate,
  suggestedDueDate,
  type DateSource,
  type LibraryResponse,
  type PlanTask,
} from "@clean-exit/shared";
import { apiError } from "../api-error";
import type { SignedInEnv } from "../app-env";
import { requireRenter } from "../auth/session";
import { database, type Database } from "../db/client";
import { task } from "../db/schema";
import { savedAnswers } from "../lease/saved-answers";
import { findOwnedMove } from "../moves/owned-move";
import { libraryOffers } from "./library-offers";
import { customTaskColumns, libraryTaskRow } from "./new-task";
import { planTaskColumns } from "./task-columns";

const DEFAULT_SOURCE: DateSource = { kind: "default" };

/**
 * GET /moves/:moveId/library lists the Library Tasks the Renter can add, and POST
 * /moves/:moveId/tasks adds one, or a Task of their own. A Library Task already in the Plan
 * answers 409, and a date before the Renter's today answers 422.
 */
export const libraryRoutes = new Hono<SignedInEnv>()
  .get("/moves/:moveId/library", requireRenter(), async (c) => {
    const db = database(c.env.DB);
    const owned = await findOwnedMove(db, c.req.param("moveId"), c.get("renterId"));
    if (!owned) return apiError(c, 404, "not_found");

    const [{ answers }, inPlan] = await Promise.all([
      savedAnswers(db, owned.id),
      templatesInPlan(db, owned.id),
    ]);
    const today = localDate(new Date(), owned.timeZone);
    const body: LibraryResponse = {
      timeZone: owned.timeZone,
      tasks: libraryOffers(LIBRARY_TASKS, anchorDates(owned, answers), today, inPlan),
    };
    return c.json(body);
  })
  .post("/moves/:moveId/tasks", requireRenter(), async (c) => {
    const request = AddTaskRequest.safeParse(await c.req.json().catch(() => undefined));
    if (!request.success) return apiError(c, 400, "invalid_request");
    const add = request.data;

    const db = database(c.env.DB);
    const owned = await findOwnedMove(db, c.req.param("moveId"), c.get("renterId"));
    if (!owned) return apiError(c, 404, "not_found");
    const today = localDate(new Date(), owned.timeZone);
    if (add.dueDate < today) return apiError(c, 422, "due_in_past");

    const ids = { id: crypto.randomUUID(), moveId: owned.id };
    let row: typeof task.$inferInsert;
    if (add.kind === "library") {
      const template = LIBRARY_TASKS.find((t) => t.id === add.templateId);
      if (!template) return apiError(c, 400, "invalid_request");
      const { answers } = await savedAnswers(db, owned.id);
      const suggestedDate = suggestedDueDate(template, anchorDates(owned, answers), today);
      row = libraryTaskRow(template, ids, { dueDate: add.dueDate, suggestedDate });
    } else {
      row = {
        ...ids,
        templateId: null,
        origin: "custom",
        ...customTaskColumns(add, owned.movingDay),
        dateSource: DEFAULT_SOURCE,
      };
    }

    // The unique index on (move, template) turns a second add of the same Library Task,
    // even two racing each other, into no row.
    const [added] = await db
      .insert(task)
      .values(row)
      .onConflictDoNothing()
      .returning(planTaskColumns);
    if (!added) return apiError(c, 409, "already_in_plan");
    const body: PlanTask = added;
    return c.json(body, 201);
  });

async function templatesInPlan(db: Database, moveId: string): Promise<Set<string>> {
  const rows = await db
    .select({ templateId: task.templateId })
    .from(task)
    .where(eq(task.moveId, moveId));
  return new Set(rows.flatMap((r) => (r.templateId ? [r.templateId] : [])));
}
