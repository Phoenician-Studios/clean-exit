import { ApiRequestError } from "../api";

/** Local development only: signs in as the seeded Renter (POST /test/sign-in). */
export async function signInAsTestRenter(): Promise<void> {
  const res = await fetch("/api/v1/test/sign-in", { method: "POST", credentials: "same-origin" });
  if (!res.ok) throw new ApiRequestError(res.status, undefined);
}
