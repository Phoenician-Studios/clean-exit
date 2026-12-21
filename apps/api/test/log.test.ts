import { describe, expect, it } from "vitest";
import { describeError, formatLogLine } from "../src/observability/log";
import { pickRequestId } from "../src/observability/request-logging";

describe("formatLogLine", () => {
  it("writes one JSON object with the time, level and fields", () => {
    const line = formatLogLine("info", { msg: "hello", requestId: "r1" }, new Date(0));
    expect(JSON.parse(line)).toEqual({
      ts: "1970-01-01T00:00:00.000Z",
      level: "info",
      msg: "hello",
      requestId: "r1",
    });
    expect(line).not.toContain("\n");
  });
});

describe("describeError", () => {
  it("keeps the name, message and stack of an Error", () => {
    const err = new TypeError("bad input");
    expect(describeError(err)).toEqual({
      name: "TypeError",
      message: "bad input",
      stack: err.stack,
    });
  });

  it("stringifies something thrown that isn't an Error", () => {
    expect(describeError("boom")).toEqual({ name: "NonError", message: "boom" });
  });
});

describe("pickRequestId", () => {
  const newId = () => "generated";

  it("uses Cloudflare's ray id when there is one", () => {
    expect(pickRequestId("8f1c2a3b4c5d6e7f-DFW", newId)).toBe("8f1c2a3b4c5d6e7f-DFW");
  });

  it("generates an id when there is no ray id", () => {
    expect(pickRequestId(undefined, newId)).toBe("generated");
    expect(pickRequestId("", newId)).toBe("generated");
  });

  it("generates an id when the ray id looks wrong", () => {
    expect(pickRequestId('x"} {"injected', newId)).toBe("generated");
    expect(pickRequestId("a".repeat(65), newId)).toBe("generated");
  });
});
