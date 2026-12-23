import { z } from "zod";

/**
 * Response of GET /api/v1/health. Shared by the API and the web app. The API answers
 * 503 with status "degraded" when it can't reach the database.
 */
export const HealthResponse = z.object({
  status: z.enum(["ok", "degraded"]),
  version: z.string(),
  database: z.enum(["reachable", "unreachable"]),
});

export type HealthResponse = z.infer<typeof HealthResponse>;
