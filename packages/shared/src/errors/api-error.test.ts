import { describe, expect, it } from "vitest";
import { ApiErrorResponse } from "./api-error";

describe("ApiErrorResponse", () => {
  it("accepts an error with a request id", () => {
    const body = { error: "internal_error", requestId: "abc" };
    expect(ApiErrorResponse.parse(body)).toEqual(body);
  });

  it("rejects an error without a request id", () => {
    expect(() => ApiErrorResponse.parse({ error: "internal_error" })).toThrow();
  });
});
