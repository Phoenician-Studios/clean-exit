import { describe, expect, it } from "vitest";
import { HealthResponse } from "./health";

describe("HealthResponse", () => {
  it("accepts a healthy body", () => {
    const body = { status: "ok", version: "abc123", database: "reachable" };
    expect(HealthResponse.parse(body)).toEqual(body);
  });

  it("accepts a degraded body", () => {
    const body = { status: "degraded", version: "abc123", database: "unreachable" };
    expect(HealthResponse.parse(body)).toEqual(body);
  });

  it("rejects an unknown status or a missing database field", () => {
    expect(() =>
      HealthResponse.parse({ status: "down", version: "abc123", database: "reachable" }),
    ).toThrow();
    expect(() => HealthResponse.parse({ status: "ok", version: "abc123" })).toThrow();
  });
});
