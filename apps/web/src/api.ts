import { ApiErrorResponse, HealthResponse } from "@clean-exit/shared";

/** A response that wasn't a success, with its status and the API's error code when it sent one. */
export class ApiRequestError extends Error {
  constructor(
    readonly status: number,
    readonly code: string | undefined,
  ) {
    super(`Request failed with ${status}${code ? ` (${code})` : ""}`);
    this.name = "ApiRequestError";
  }
}

/** True when the request failed because nobody is signed in. */
export function isSignedOut(err: unknown): boolean {
  return err instanceof ApiRequestError && err.status === 401;
}

/** Calls the API and checks the response with a shared schema. Throws ApiRequestError on failure. */
export async function send<T>(
  path: string,
  schema: { parse(input: unknown): T },
  init?: RequestInit,
): Promise<T> {
  const res = await fetch(`/api/v1${path}`, { credentials: "same-origin", ...init });
  const body: unknown = await res.json().catch(() => undefined);
  if (!res.ok) {
    const parsed = ApiErrorResponse.safeParse(body);
    throw new ApiRequestError(res.status, parsed.success ? parsed.data.error : undefined);
  }
  return schema.parse(body);
}

/** For send(): a response with no body, such as 204 No Content. */
export const NO_CONTENT = { parse: (): void => undefined };

/**
 * How queries retry: a couple of times for a network or server problem, never for a 401,
 * since signing in is the only fix for that.
 */
export function retryUnlessSignedOut(failures: number, err: unknown): boolean {
  return !isSignedOut(err) && failures < 2;
}

export function fetchHealth(): Promise<HealthResponse> {
  return send("/health", HealthResponse);
}
