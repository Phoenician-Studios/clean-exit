import { describe, expect, it } from "vitest";
import { currentMove } from "./use-current-move";

describe("currentMove", () => {
  it("picks the soonest Move that hasn't closed", () => {
    const moves = [
      { id: "next-year", movingDay: "2028-01-01", status: "planning" as const },
      { id: "closed", movingDay: "2026-06-01", status: "closed" as const },
      { id: "soon", movingDay: "2027-04-01", status: "planning" as const },
    ];
    expect(currentMove(moves)?.id).toBe("soon");
  });

  it("falls back to the latest Move when every one has closed", () => {
    const moves = [
      { id: "old", movingDay: "2025-06-01", status: "closed" as const },
      { id: "newer", movingDay: "2026-06-01", status: "closed" as const },
    ];
    expect(currentMove(moves)?.id).toBe("newer");
  });

  it("picks the Move the Renter chose, and ignores an id they don't have", () => {
    const moves = [
      { id: "closed", movingDay: "2026-06-01", status: "closed" as const },
      { id: "soon", movingDay: "2027-04-01", status: "planning" as const },
    ];
    expect(currentMove(moves, "closed")?.id).toBe("closed");
    expect(currentMove(moves, "someone-elses")?.id).toBe("soon");
  });

  it("has nothing to pick without Moves", () => {
    expect(currentMove([])).toBeUndefined();
  });
});
