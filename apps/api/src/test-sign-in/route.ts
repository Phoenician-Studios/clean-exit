import { Hono } from "hono";
import { setCookie } from "hono/cookie";
import { eq } from "drizzle-orm";
import type { ApiErrorResponse, TestSignInResponse } from "@clean-exit/shared";
import { database } from "../db/client";
import { renter, session } from "../db/schema";
import type { AppEnv } from "../app-env";
import {
  SEEDED_RENTER_ID,
  SESSION_COOKIE,
  TEST_SESSION_DAYS,
  newSessionToken,
  testSignInAllowed,
} from "./policy";

const DAY_MS = 86_400_000;

/**
 * POST /test/sign-in: starts a session as the seeded Renter. In production it answers
 * 404, exactly as if the route didn't exist.
 */
export const testSignIn = new Hono<AppEnv>().post("/sign-in", async (c) => {
  if (!testSignInAllowed(c.env.ENVIRONMENT)) return c.notFound();

  const db = database(c.env.DB);
  const seeded = await db.query.renter.findFirst({ where: eq(renter.id, SEEDED_RENTER_ID) });
  if (!seeded) {
    const body: ApiErrorResponse = { error: "seed_missing", requestId: c.get("requestId") };
    return c.json(body, 409);
  }

  const now = new Date();
  const expiresAt = new Date(now.getTime() + TEST_SESSION_DAYS * DAY_MS);
  const token = newSessionToken();
  await db.insert(session).values({
    id: crypto.randomUUID(),
    token,
    renterId: seeded.id,
    expiresAt,
    createdAt: now,
    updatedAt: now,
  });

  setCookie(c, SESSION_COOKIE, token, {
    httpOnly: true,
    secure: c.env.ENVIRONMENT !== "local",
    sameSite: "Lax",
    path: "/",
    expires: expiresAt,
  });
  const body: TestSignInResponse = { renterId: seeded.id, expiresAt: expiresAt.toISOString() };
  return c.json(body);
});
