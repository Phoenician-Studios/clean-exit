import type { Env } from "./env";

/** Hono's view of the Worker: its bindings, plus what middleware puts on the context. */
export type AppEnv = { Bindings: Env; Variables: { requestId: string } };

/** Routes behind requireRenter also know who is calling. */
export type SignedInEnv = { Bindings: Env; Variables: { requestId: string; renterId: string } };
