import { Hono } from "hono";
import type { HealthResponse } from "@clean-exit/shared";
import type { AppEnv } from "./app-env";
import { pingDatabase } from "./db/ping";
import { handleError, requestLogging } from "./observability/request-logging";
import { depositRoutes } from "./deposit/routes";
import { leaseRoutes } from "./lease/routes";
import { letterRoutes } from "./letters/routes";
import { moveRoutes } from "./moves/routes";
import { planRoutes } from "./plan/routes";
import { libraryRoutes } from "./plan/library-routes";
import { testSignIn } from "./test-sign-in/route";

// Version 1 of the API. Routes are added here and served under /api/v1.
const v1 = new Hono<AppEnv>();

v1.get("/health", async (c) => {
  const db = await pingDatabase(c.env.DB);
  const body: HealthResponse = {
    status: db === "reachable" ? "ok" : "degraded",
    version: c.env.BUILD_VERSION,
    database: db,
  };
  return c.json(body, db === "reachable" ? 200 : 503);
});

v1.route("/test", testSignIn);
v1.route("/moves", moveRoutes);
v1.route("/", planRoutes);
v1.route("/", leaseRoutes);
v1.route("/", libraryRoutes);
v1.route("/", letterRoutes);
v1.route("/", depositRoutes);

// The Worker's app. Logging and error handling sit on the outer app, so every
// request is logged, including ones outside /api/v1.
export const app = new Hono<AppEnv>();
app.use(requestLogging());
app.onError(handleError);
app.route("/api/v1", v1);
