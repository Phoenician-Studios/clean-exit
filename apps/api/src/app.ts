import { Hono } from "hono";
import type { HealthResponse } from "@clean-exit/shared";
import type { Env } from "./env";
import { handleError, requestLogging } from "./observability/request-logging";

export const app = new Hono<{ Bindings: Env; Variables: { requestId: string } }>().basePath(
  "/api/v1",
);

app.use(requestLogging());
app.onError(handleError);

app.get("/health", (c) => {
  const body: HealthResponse = { status: "ok", version: c.env.BUILD_VERSION };
  return c.json(body);
});
