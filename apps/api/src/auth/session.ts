import type { MiddlewareHandler } from "hono";
import { getCookie } from "hono/cookie";
import { and, eq, gt } from "drizzle-orm";
import type { ApiErrorResponse } from "@clean-exit/shared";
import type { SignedInEnv } from "../app-env";
import { database } from "../db/client";
import { session } from "../db/schema";

/** The cookie that carries a session token. */
export const SESSION_COOKIE = "ce_session";

/**
 * Lets a request through only with a live session, and puts the Renter's id on the context.
 * Anything else gets a 401. Sessions come from the session table, which test sign-in fills
 * today and Better Auth fills once sign-in exists (CE-32), when this reads its session instead.
 */
export function requireRenter(): MiddlewareHandler<SignedInEnv> {
  return async (c, next) => {
    const token = getCookie(c, SESSION_COOKIE);
    const found = token
      ? await database(c.env.DB)
          .select({ renterId: session.renterId })
          .from(session)
          .where(and(eq(session.token, token), gt(session.expiresAt, new Date())))
          .get()
      : undefined;
    if (!found) {
      const body: ApiErrorResponse = { error: "unauthorized", requestId: c.get("requestId") };
      return c.json(body, 401);
    }
    c.set("renterId", found.renterId);
    await next();
  };
}
