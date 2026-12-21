import { Hono } from "hono";
import type { HealthResponse } from "@clean-exit/shared";
import type { Env } from "./env";
import { handleError, requestLogging } from "./observability/request-logging";

type AppEnv = { Bindings: Env; Variables: { requestId: string } };

// Version 1 of the API. Routes are added here and served under /api/v1.
const v1 = new Hono<AppEnv>();

v1.get("/health", (c) => {
  const body: HealthResponse = { status: "ok", version: c.env.BUILD_VERSION };
  return c.json(body);
});

// The Worker's app. Logging and error handling sit on the outer app, so every
// request is logged, including ones outside /api/v1.
export const app = new Hono<AppEnv>();
app.use(requestLogging());
app.onError(handleError);
app.route("/api/v1", v1);
