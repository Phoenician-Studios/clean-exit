import { exports } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { HealthResponse } from "@clean-exit/shared";

describe("GET /api/v1/health", () => {
  it("returns ok and the build version", async () => {
    const res = await exports.default.fetch("http://localhost/api/v1/health");

    expect(res.status).toBe(200);
    const body = HealthResponse.parse(await res.json());
    expect(body).toEqual({ status: "ok", version: "dev" });
  });

  it("returns 404 for unknown routes", async () => {
    const res = await exports.default.fetch("http://localhost/api/v1/nope");
    expect(res.status).toBe(404);
  });
});
