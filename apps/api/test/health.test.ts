import { env, exports } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { HealthResponse } from "@clean-exit/shared";
import { app } from "../src/app";

describe("GET /api/v1/health", () => {
  it("returns ok, the build version and a reachable database", async () => {
    const res = await exports.default.fetch("http://localhost/api/v1/health");

    expect(res.status).toBe(200);
    const body = HealthResponse.parse(await res.json());
    expect(body).toEqual({ status: "ok", version: "dev", database: "reachable" });
  });

  it("answers 503 and degraded when the database can't be reached", async () => {
    const brokenDb = {
      prepare() {
        throw new Error("D1 is down");
      },
    } as unknown as D1Database;
    const res = await app.request("/api/v1/health", {}, { ...env, DB: brokenDb });

    expect(res.status).toBe(503);
    expect(HealthResponse.parse(await res.json())).toEqual({
      status: "degraded",
      version: "dev",
      database: "unreachable",
    });
  });

  it("returns 404 for unknown routes", async () => {
    const res = await exports.default.fetch("http://localhost/api/v1/nope");
    expect(res.status).toBe(404);
  });
});
