import { describe, expect, it } from "vitest";
import { HealthResponse } from "./health";

describe("HealthResponse", () => {
  it("accepts a valid body", () => {
    expect(HealthResponse.parse({ status: "ok", version: "abc123" })).toEqual({
      status: "ok",
      version: "abc123",
    });
  });

  it("rejects an unknown status", () => {
    expect(() => HealthResponse.parse({ status: "down", version: "abc123" })).toThrow();
  });
});
