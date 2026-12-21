import type { Context, ErrorHandler, MiddlewareHandler } from "hono";
import { routePath } from "hono/route";
import type { ApiErrorResponse } from "@clean-exit/shared";
import { describeError, log } from "./log";

export const REQUEST_ID_HEADER = "x-request-id";

/**
 * Picks the request id: Cloudflare's ray id when there is one, so a log line
 * can be matched to Cloudflare's own logs, otherwise a fresh UUID. A
 * client-supplied x-request-id is ignored, since it can't be trusted.
 */
export function pickRequestId(cfRay: string | undefined, newId: () => string): string {
  return cfRay && /^[A-Za-z0-9-]{1,64}$/.test(cfRay) ? cfRay : newId();
}

function requestIdOf(c: Context): string {
  return (c.get("requestId") as string | undefined) ?? "unknown";
}

/**
 * Gives each request an id, returns it in the x-request-id header and writes
 * one log line when the response is ready. The line holds the route pattern
 * (for example /api/v1/moves/:id), never the raw path or query, so ids and
 * search terms in URLs stay out of the logs.
 */
export function requestLogging(): MiddlewareHandler {
  return async (c, next) => {
    const requestId = pickRequestId(c.req.header("cf-ray"), () => crypto.randomUUID());
    c.set("requestId", requestId);
    const started = Date.now();

    await next();

    c.header(REQUEST_ID_HEADER, requestId);
    const status = c.res.status;
    log(status >= 500 ? "error" : "info", {
      msg: "request",
      requestId,
      method: c.req.method,
      route: routePath(c, -1),
      status,
      durationMs: Date.now() - started,
    });
  };
}

/** Turns an unhandled error into a 500 with the request id, and logs the stack. */
export const handleError: ErrorHandler = (err, c) => {
  const requestId = requestIdOf(c);
  log("error", {
    msg: "unhandled error",
    requestId,
    method: c.req.method,
    route: routePath(c, -1),
    error: describeError(err),
  });
  const body: ApiErrorResponse = { error: "internal_error", requestId };
  return c.json(body, 500);
};
