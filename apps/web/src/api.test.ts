import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiRequestError, isSignedOut, retryUnlessSignedOut } from "./api";
import { fetchMoves } from "./move/api";
import { changeTask } from "./plan/api";

afterEach(() => {
  vi.unstubAllGlobals();
});

function respond(status: number, body: unknown) {
  const fetchMock = vi.fn(async () => new Response(JSON.stringify(body), { status }));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

describe("API client", () => {
  it("parses a successful response with the shared schema", async () => {
    respond(200, { moves: [{ id: "m1", movingDay: "2027-03-20", status: "planning" }] });
    expect(await fetchMoves()).toEqual({
      moves: [{ id: "m1", movingDay: "2027-03-20", status: "planning" }],
    });
  });

  it("turns an error response into an ApiRequestError with the API's code", async () => {
    respond(422, { error: "snooze_in_past", requestId: "r1" });
    const err = await changeTask("t1", { action: "snooze", until: "2020-01-01" }).catch(
      (e: unknown) => e,
    );
    expect(err).toBeInstanceOf(ApiRequestError);
    expect(err).toMatchObject({ status: 422, code: "snooze_in_past" });
  });

  it("sends a change as a PATCH with a JSON body", async () => {
    const fetchMock = respond(200, {
      id: "t1",
      origin: "core",
      title: "T",
      why: "W",
      howTo: "H",
      dueDate: "2027-03-01",
      optional: false,
      status: "done",
      skipReason: null,
      editedByRenter: false,
    });
    await changeTask("t1", { action: "complete" });
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/v1/tasks/t1",
      expect.objectContaining({ method: "PATCH", body: '{"action":"complete"}' }),
    );
  });

  it("copes with an error response that isn't JSON", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("Bad gateway", { status: 502 })),
    );
    await expect(fetchMoves()).rejects.toMatchObject({ status: 502, code: undefined });
  });
});

describe("isSignedOut", () => {
  it("is true only for a 401", () => {
    expect(isSignedOut(new ApiRequestError(401, "unauthorized"))).toBe(true);
    expect(isSignedOut(new ApiRequestError(500, undefined))).toBe(false);
    expect(isSignedOut(new Error("offline"))).toBe(false);
  });
});

describe("retryUnlessSignedOut", () => {
  it("retries a server error twice, then stops", () => {
    const err = new ApiRequestError(503, undefined);
    expect(retryUnlessSignedOut(0, err)).toBe(true);
    expect(retryUnlessSignedOut(1, err)).toBe(true);
    expect(retryUnlessSignedOut(2, err)).toBe(false);
  });

  it("never retries a 401", () => {
    expect(retryUnlessSignedOut(0, new ApiRequestError(401, "unauthorized"))).toBe(false);
  });
});
