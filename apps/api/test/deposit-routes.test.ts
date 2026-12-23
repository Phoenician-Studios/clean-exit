import { beforeEach, describe, expect, it } from "vitest";
import { DepositResponse } from "@clean-exit/shared";
import { clearData, loadSeeds } from "./seed-helpers";
import { insertOtherRenter, request, signedInCookie } from "./sign-in-helpers";

let cookie: string;

beforeEach(async () => {
  await clearData();
  await loadSeeds();
  cookie = await signedInCookie();
});

async function deposit(moveId: string) {
  const res = await request(`/moves/${moveId}/deposit`, cookie);
  expect(res.status).toBe(200);
  return DepositResponse.parse(await res.json()).deposit;
}

describe("GET /api/v1/moves/:id/deposit", () => {
  it("returns the closed seeded Move's Deposit, received in part", async () => {
    expect(await deposit("seed-move-closed")).toMatchObject({
      amountCents: 120000,
      receivedCents: 90000,
      status: "received",
    });
  });

  it("returns null for a Move whose Deposit isn't tracked yet", async () => {
    expect(await deposit("seed-move")).toBeNull();
  });

  it("answers 401 without a session and 404 for another Renter's Move", async () => {
    expect((await request("/moves/seed-move-closed/deposit", undefined)).status).toBe(401);
    const other = await insertOtherRenter();
    expect((await request(`/moves/${other.moveId}/deposit`, cookie)).status).toBe(404);
  });
});
