import { describe, expect, it } from "vitest";
import { DepositResponse } from "./deposit-api";

const RECEIVED = {
  amountCents: 120000,
  movedOutOn: "2027-01-31",
  dueBy: "2027-03-02",
  receivedCents: 90000,
  receivedOn: "2027-02-25",
  status: "received",
};

describe("DepositResponse", () => {
  it("accepts a tracked Deposit and no Deposit yet", () => {
    expect(DepositResponse.parse({ deposit: RECEIVED }).deposit?.receivedCents).toBe(90000);
    expect(DepositResponse.parse({ deposit: null }).deposit).toBeNull();
  });

  it("accepts an amount the lease doesn't state, and nothing received yet", () => {
    const waiting = {
      ...RECEIVED,
      amountCents: null,
      receivedCents: null,
      receivedOn: null,
      status: "waiting",
    };
    expect(DepositResponse.safeParse({ deposit: waiting }).success).toBe(true);
  });

  it("refuses negative amounts and dates that aren't dates", () => {
    expect(DepositResponse.safeParse({ deposit: { ...RECEIVED, receivedCents: -1 } }).success).toBe(
      false,
    );
    expect(DepositResponse.safeParse({ deposit: { ...RECEIVED, dueBy: "soon" } }).success).toBe(
      false,
    );
  });
});
