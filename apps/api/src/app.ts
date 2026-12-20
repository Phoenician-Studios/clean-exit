import { Hono } from "hono";
import type { HealthResponse } from "@clean-exit/shared";
import type { Env } from "./env";

export const app = new Hono<{ Bindings: Env }>().basePath("/api/v1");

app.get("/health", (c) => {
  const body: HealthResponse = { status: "ok", version: c.env.BUILD_VERSION };
  return c.json(body);
});
