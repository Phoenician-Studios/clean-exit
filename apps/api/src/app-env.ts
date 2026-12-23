import type { Env } from "./env";

/** Hono's view of the Worker: its bindings, plus what middleware puts on the context. */
export type AppEnv = { Bindings: Env; Variables: { requestId: string } };
