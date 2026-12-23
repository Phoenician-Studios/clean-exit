import type { Env } from "../env";

/** What a job's handler gets besides its payload. */
export interface JobContext {
  env: Env;
  jobId: string;
  /** 1 on the first run, 2 on the first retry, and so on. */
  attempt: number;
}

/**
 * One kind of background job. `payload` checks the stored JSON before the handler sees it;
 * any Zod schema fits. Jobs run at least once, so `run` must be safe to repeat.
 *
 * A handler that throws is retried. Its error message is saved on the job and logged, so it
 * must name ids, never what a Renter wrote: no addresses, names, emails or lease text.
 */
export interface JobDefinition<Payload> {
  kind: string;
  payload: { parse(input: unknown): Payload };
  run(payload: Payload, context: JobContext): Promise<void>;
}

/** Identity function that lets TypeScript infer the payload type from the parser. */
export function defineJob<Payload>(definition: JobDefinition<Payload>): JobDefinition<Payload> {
  return definition;
}

export type JobRegistry = ReadonlyMap<string, JobDefinition<unknown>>;

/** Indexes job definitions by kind. Two definitions with the same kind are a programming error. */
export function createRegistry(definitions: readonly JobDefinition<unknown>[]): JobRegistry {
  const registry = new Map<string, JobDefinition<unknown>>();
  for (const definition of definitions) {
    if (registry.has(definition.kind)) {
      throw new Error(`Job kind "${definition.kind}" is defined twice`);
    }
    registry.set(definition.kind, definition);
  }
  return registry;
}
