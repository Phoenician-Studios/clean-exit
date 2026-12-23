import type { Context } from "hono";
import type { ContentfulStatusCode } from "hono/utils/http-status";
import type { ApiErrorResponse } from "@clean-exit/shared";
import type { AppEnv } from "./app-env";

/** An error response in the shared shape, carrying the request id. */
export function apiError<E extends AppEnv>(
  c: Context<E>,
  status: ContentfulStatusCode,
  error: string,
) {
  const body: ApiErrorResponse = { error, requestId: c.get("requestId") };
  return c.json(body, status);
}
