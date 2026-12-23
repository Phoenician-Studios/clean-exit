import { env, exports } from "cloudflare:workers";
import { beforeEach, describe, expect, it } from "vitest";
import { TestSignInResponse } from "@clean-exit/shared";
import { app } from "../src/app";
import { SESSION_COOKIE, testSignInAllowed } from "../src/test-sign-in/policy";
import { clearData, loadSeeds } from "./seed-helpers";

const signIn = () =>
  exports.default.fetch("http://localhost/api/v1/test/sign-in", { method: "POST" });

describe("testSignInAllowed", () => {
  it.each([
    ["local", true],
    ["staging", true],
    ["production", false],
    ["Production", false],
    ["", false],
    [undefined, false],
  ])("%s -> %s", (environment, allowed) => {
    expect(testSignInAllowed(environment)).toBe(allowed);
  });
});

describe("POST /api/v1/test/sign-in", () => {
  beforeEach(clearData);

  it("signs in as the seeded Renter and stores the session", async () => {
    await loadSeeds();
    const res = await signIn();

    expect(res.status).toBe(200);
    const body = TestSignInResponse.parse(await res.json());
    expect(body.renterId).toBe("seed-renter");
    const cookie = res.headers.get("set-cookie") ?? "";
    expect(cookie).toMatch(new RegExp(`^${SESSION_COOKIE}=[0-9a-f]{64};`));
    expect(cookie).toContain("HttpOnly");

    const token = cookie.split(";")[0]!.split("=")[1];
    const row = await env.DB.prepare("SELECT renter_id FROM session WHERE token = ?")
      .bind(token)
      .first<{ renter_id: string }>();
    expect(row?.renter_id).toBe("seed-renter");
  });

  it("says the seed is missing instead of failing", async () => {
    const res = await signIn();
    expect(res.status).toBe(409);
    expect(await res.json()).toMatchObject({ error: "seed_missing" });
  });

  it("is refused in production, as if the route didn't exist", async () => {
    await loadSeeds();
    const res = await app.request(
      "/api/v1/test/sign-in",
      { method: "POST" },
      { ...env, ENVIRONMENT: "production" },
    );
    expect(res.status).toBe(404);
    expect(res.headers.get("set-cookie")).toBeNull();
    const sessions = await env.DB.prepare("SELECT count(*) AS n FROM session").first<{
      n: number;
    }>();
    expect(sessions?.n).toBe(0);
  });
});
