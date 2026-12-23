import { z } from "zod";

/**
 * Response of POST /api/v1/test/sign-in, which signs in as the seeded Renter on local
 * and staging so features can be built before real sign-in (CE-32) exists.
 */
export const TestSignInResponse = z.object({
  renterId: z.string().min(1),
  /** ISO 8601 instant in UTC. */
  expiresAt: z.iso.datetime(),
});
export type TestSignInResponse = z.infer<typeof TestSignInResponse>;
