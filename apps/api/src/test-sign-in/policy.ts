import type { Environment } from "../env";

/** The Renter that seeds/dev-renter.sql creates, and the only one test sign-in signs in as. */
export const SEEDED_RENTER_ID = "seed-renter";

export { SESSION_COOKIE } from "../auth/session";

/** How long a test session lasts. */
export const TEST_SESSION_DAYS = 7;

/**
 * Test sign-in exists only on local and staging. Anything else, including a missing or
 * misspelled value, counts as production, so a config mistake can't switch it on there.
 */
export function testSignInAllowed(environment: string | undefined): boolean {
  const allowed: readonly Environment[] = ["local", "staging"];
  return allowed.includes(environment as Environment);
}

/** A session token: 32 random bytes as hex. */
export function newSessionToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}
