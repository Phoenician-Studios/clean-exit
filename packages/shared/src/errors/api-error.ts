import { z } from "zod";

/**
 * Body of every error response from the API. The request id matches the
 * x-request-id response header and the API's log line for the request, so a
 * Renter's bug report can quote it.
 */
export const ApiErrorResponse = z.object({
  error: z.string(),
  requestId: z.string(),
});

export type ApiErrorResponse = z.infer<typeof ApiErrorResponse>;
