import { Hono } from "hono";
import { and, asc, eq } from "drizzle-orm";
import { localDate, TaskChange, type PlanResponse, type PlanTask } from "@clean-exit/shared";
import { apiError } from "../api-error";
import type { SignedInEnv } from "../app-env";
import { requireRenter } from "../auth/session";
import { database } from "../db/client";
import { move, renter, task } from "../db/schema";
import { applyTaskChange } from "./task-change";

const planTaskColumns = {
  id: task.id,
  origin: task.origin,
  title: task.title,
  why: task.why,
  howTo: task.howTo,
  dueDate: task.dueDate,
  optional: task.optional,
  status: task.status,
  skipReason: task.skipReason,
  editedByRenter: task.editedByRenter,
};

/**
 * GET /moves/:moveId/tasks and PATCH /tasks/:taskId. Both answer 404 for a Move or Task
 * that isn't the caller's, the same as for one that doesn't exist. The session check sits on
 * each route rather than in use(), because this app is mounted at the root of /api/v1.
 */
export const planRoutes = new Hono<SignedInEnv>()
  .get("/moves/:moveId/tasks", requireRenter(), async (c) => {
    const db = database(c.env.DB);
    const owned = await db
      .select({ id: move.id, movingDay: move.movingDay, timeZone: renter.timeZone })
      .from(move)
      .innerJoin(renter, eq(renter.id, move.renterId))
      .where(and(eq(move.id, c.req.param("moveId")), eq(move.renterId, c.get("renterId"))))
      .get();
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
    const taskId = c.req.param("taskId");
    const owned = await db
      .select({ id: task.id, timeZone: renter.timeZone })
      .from(task)
      .innerJoin(move, eq(move.id, task.moveId))
      .innerJoin(renter, eq(renter.id, move.renterId))
      .where(and(eq(task.id, taskId), eq(move.renterId, c.get("renterId"))))
      .get();
    if (!owned) return apiError(c, 404, "not_found");

    const result = applyTaskChange(change.data, localDate(new Date(), owned.timeZone));
    if (!result.ok) return apiError(c, 422, result.error);

    const [updated] = await db
      .update(task)
      .set(result.columns)
      .where(eq(task.id, owned.id))
      .returning(planTaskColumns);
    const body: PlanTask | undefined = updated;
    return body ? c.json(body) : apiError(c, 404, "not_found");
  });
