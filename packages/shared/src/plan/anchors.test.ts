import { describe, expect, it } from "vitest";
import { anchorDates, suggestedDueDate } from "./anchors";

const MOVE = { movingDay: "2027-05-31" };

describe("anchorDates", () => {
  it("uses Moving Day for every anchor when nothing else is known", () => {
    expect(anchorDates(MOVE, [])).toEqual({
      moving_day: "2027-05-31",
      lease_end: "2027-05-31",
      move_out: "2027-05-31",
    });
  });

  it("takes lease end from the Lease Answer and move-out from the Move", () => {
    expect(
      anchorDates({ ...MOVE, moveOut: "2027-06-02" }, [
        { question: "lease_end", notStated: false, value: "2027-06-30" },
      ]),
    ).toMatchObject({ lease_end: "2027-06-30", move_out: "2027-06-02" });
  });

  it("falls back to Moving Day when the lease doesn't state its end", () => {
    expect(
      anchorDates(MOVE, [{ question: "lease_end", notStated: true, value: null }]).lease_end,
    ).toBe("2027-05-31");
  });
});

describe("suggestedDueDate", () => {
  const anchors = anchorDates(MOVE, []);

  it("counts the offset from the template's anchor", () => {
    expect(suggestedDueDate({ anchor: "moving_day", offsetDays: -14 }, anchors, "2027-01-01")).toBe(
      "2027-05-17",
    );
  });

  it("suggests today when that date has already passed", () => {
    expect(suggestedDueDate({ anchor: "moving_day", offsetDays: -60 }, anchors, "2027-05-01")).toBe(
      "2027-05-01",
    );
  });
});
