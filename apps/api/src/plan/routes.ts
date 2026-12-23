import { Hono } from "hono";
import { and, asc, eq } from "drizzle-orm";
import {
  localDate,
  TaskChange,
  type PlanResponse,
  type PlanTask,
  type TaskOrigin,
} from "@clean-exit/shared";
import { apiError } from "../api-error";
import type { SignedInEnv } from "../app-env";
import { requireRenter } from "../auth/session";
import { database, type Database } from "../db/client";
import { move, renter, task } from "../db/schema";
import { findOwnedMove } from "../moves/owned-move";
import { applyTaskChange } from "./task-change";
import { planTaskColumns } from "./task-columns";

/**
 * GET /moves/:moveId/tasks, PATCH /tasks/:taskId and DELETE /tasks/:taskId. All answer 404 for a Move or Task
 * that isn't the caller's, the same as for one that doesn't exist. The session check sits on
 * each route rather than in use(), because this app is mounted at the root of /api/v1.
 */
export const planRoutes = new Hono<SignedInEnv>()
  .get("/moves/:moveId/tasks", requireRenter(), async (c) => {
    const db = database(c.env.DB);
    const owned = await findOwnedMove(db, c.req.param("moveId"), c.get("renterId"));
    if (!owned) return apiError(c, 404, "not_found");

    const tasks: PlanTask[] = await db
      .select(planTaskColumns)
      .from(task)
      .where(eq(task.moveId, owned.id))
      .orderBy(asc(task.dueDate), asc(task.title));
    const body: PlanResponse = {
      moveId: owned.id,
      movingDay: owned.movingDay,
      timeZone: owned.timeZone,
      tasks,
    };
    return c.json(body);
  })
  .patch("/tasks/:taskId", requireRenter(), async (c) => {
    const change = TaskChange.safeParse(await c.req.json().catch(() => undefined));
    if (!change.success) return apiError(c, 400, "invalid_request");

    const db = database(c.env.DB);
    const owned = await findOwnedTask(db, c.req.param("taskId"), c.get("renterId"));
    if (!owned) return apiError(c, 404, "not_found");

    const result = applyTaskChange(change.data, {
      today: localDate(new Date(), owned.timeZone),
      origin: owned.origin,
      movingDay: owned.movingDay,
    });
    if (!result.ok) return apiError(c, 422, result.error);

    const [updated] = await db
      .update(task)
      .set(result.columns)
      .where(eq(task.id, owned.id))
      .returning(planTaskColumns);
    const body: PlanTask | undefined = updated;
    return body ? c.json(body) : apiError(c, 404, "not_found");
  })
  .delete("/tasks/:taskId", requireRenter(), async (c) => {
    const db = database(c.env.DB);
    const owned = await findOwnedTask(db, c.req.param("taskId"), c.get("renterId"));
    if (!owned) return apiError(c, 404, "not_found");
    // Core and Rule Tasks are what the plan says the Renter needs; they can be skipped, not deleted.
    if (!DELETABLE.has(owned.origin)) return apiError(c, 422, "not_deletable");

    await db.delete(task).where(eq(task.id, owned.id));
    return c.body(null, 204);
  });

/** Tasks the Renter added, from the library or in their own words. */
const DELETABLE: ReadonlySet<TaskOrigin> = new Set(["library", "custom"]);

/** The Task with this id, and what a change needs to know about it, if it's this Renter's. */
function findOwnedTask(db: Database, taskId: string, renterId: string) {
  return db
    .select({
      id: task.id,
      origin: task.origin,
      movingDay: move.movingDay,
      timeZone: renter.timeZone,
    })
    .from(task)
    .innerJoin(move, eq(move.id, task.moveId))
    .innerJoin(renter, eq(renter.id, move.renterId))
    .where(and(eq(task.id, taskId), eq(move.renterId, renterId)))
    .get();
}
