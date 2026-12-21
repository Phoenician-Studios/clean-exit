import { exports } from "cloudflare:workers";
import { Hono } from "hono";
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from "vitest";
import { ApiErrorResponse } from "@clean-exit/shared";
import { handleError, requestLogging } from "../src/observability/request-logging";

let logSpy: MockInstance<typeof console.log>;
let errorSpy: MockInstance<typeof console.error>;

beforeEach(() => {
  logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
  errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
});

/** Every JSON line the API wrote, from console.log and console.error. */
function loggedLines(): Record<string, unknown>[] {
  return [...logSpy.mock.calls, ...errorSpy.mock.calls].map(([line]) => JSON.parse(String(line)));
}

function rawLogText(): string {
  return [...logSpy.mock.calls, ...errorSpy.mock.calls].map(([line]) => String(line)).join("\n");
}

describe("request logging on the Worker", () => {
  it("returns a request id and writes one line for a request", async () => {
    const res = await exports.default.fetch("http://localhost/api/v1/health");

    expect(res.status).toBe(200);
    const requestId = res.headers.get("x-request-id");
    expect(requestId).toBeTruthy();

    const lines = loggedLines();
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatchObject({
      level: "info",
      msg: "request",
      requestId,
      method: "GET",
      route: "/api/v1/health",
      status: 200,
    });
    expect(lines[0]?.durationMs).toEqual(expect.any(Number));
  });

  it.each(["/", "/favicon.ico"])("logs requests outside /api/v1 too, such as %s", async (path) => {
    const res = await exports.default.fetch(`http://localhost${path}`);

    expect(res.status).toBe(404);
    expect(res.headers.get("x-request-id")).toBeTruthy();
    expect(loggedLines()).toEqual([
      expect.objectContaining({
        msg: "request",
        status: 404,
        requestId: res.headers.get("x-request-id"),
      }),
    ]);
  });

  it("uses the cf-ray header as the request id and ignores a client's own id", async () => {
    const res = await exports.default.fetch(
      new Request("http://localhost/api/v1/health", {
        headers: { "cf-ray": "8f1c2a3b4c5d6e7f-DFW", "x-request-id": "chosen-by-client" },
      }),
    );

    expect(res.headers.get("x-request-id")).toBe("8f1c2a3b4c5d6e7f-DFW");
    expect(loggedLines()[0]?.requestId).toBe("8f1c2a3b4c5d6e7f-DFW");
  });

  it("logs unknown routes without the raw path", async () => {
    const res = await exports.default.fetch("http://localhost/api/v1/no-such-thing?email=a@b.co");

    expect(res.status).toBe(404);
    expect(res.headers.get("x-request-id")).toBeTruthy();
    expect(loggedLines()).toEqual([expect.objectContaining({ status: 404, method: "GET" })]);
    expect(rawLogText()).not.toContain("no-such-thing");
    expect(rawLogText()).not.toContain("a@b.co");
  });
});

describe("request logging with route parameters and errors", () => {
  // A small app with the same middleware, so the tests don't need test-only routes on the real API.
  const app = new Hono<{ Variables: { requestId: string } }>().basePath("/api/v1");
  app.use(requestLogging());
  app.onError(handleError);
  app.post("/moves/:moveId/notes", (c) => c.json({ ok: true }));
  app.get("/boom", () => {
    throw new Error("database unreachable");
  });

  it("logs the route pattern, never the path, query or body", async () => {
    const res = await app.request("/api/v1/moves/move-8812/notes?street=12+Elm+St", {
      method: "POST",
      body: JSON.stringify({ note: "Landlord is Jane Doe" }),
      headers: { "content-type": "application/json" },
    });

    expect(res.status).toBe(200);
    expect(loggedLines()).toEqual([
      expect.objectContaining({
        route: "/api/v1/moves/:moveId/notes",
        method: "POST",
        status: 200,
      }),
    ]);
    const text = rawLogText();
    expect(text).not.toContain("move-8812");
    expect(text).not.toContain("Elm");
    expect(text).not.toContain("Jane Doe");
  });

  it("returns a 500 with the request id and logs the stack", async () => {
    const res = await app.request("/api/v1/boom");

    expect(res.status).toBe(500);
    const body = ApiErrorResponse.parse(await res.json());
    expect(body.error).toBe("internal_error");
    expect(body.requestId).toBe(res.headers.get("x-request-id"));

    const lines = loggedLines();
    const errorLine = lines.find((l) => l.msg === "unhandled error");
    expect(errorLine).toMatchObject({
      level: "error",
      requestId: body.requestId,
      route: "/api/v1/boom",
      error: { name: "Error", message: "database unreachable" },
    });
    expect((errorLine?.error as { stack?: string }).stack).toContain("database unreachable");

    const requestLine = lines.find((l) => l.msg === "request");
    expect(requestLine).toMatchObject({ level: "error", status: 500, requestId: body.requestId });
  });
});
