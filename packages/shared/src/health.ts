import { z } from "zod";

/** Response of GET /api/v1/health. Shared by the API and the web app. */
export const HealthResponse = z.object({
  status: z.literal("ok"),
  version: z.string(),
});

export type HealthResponse = z.infer<typeof HealthResponse>;
