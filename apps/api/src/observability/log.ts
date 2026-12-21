/**
 * Structured logging for the API. Every line is one JSON object, which
 * Cloudflare Workers Logs indexes by field.
 *
 * Never put what a Renter wrote or uploaded in a log line: no lease text,
 * addresses, names, emails or photos. Log ids instead.
 */

export type LogLevel = "info" | "warn" | "error";

/** Fields every log line carries. Callers add their own fields alongside. */
export interface LogFields {
  msg: string;
  [field: string]: unknown;
}

/** Builds the JSON line for a log entry. Pure, so it can be tested on its own. */
export function formatLogLine(level: LogLevel, fields: LogFields, now: Date): string {
  return JSON.stringify({ ts: now.toISOString(), level, ...fields });
}

export function log(level: LogLevel, fields: LogFields): void {
  const line = formatLogLine(level, fields, new Date());
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.log(line);
}

/** The parts of an error worth logging. Non-Error values are stringified. */
export interface ErrorDetails {
  name: string;
  message: string;
  stack?: string;
}

export function describeError(err: unknown): ErrorDetails {
  if (!(err instanceof Error)) return { name: "NonError", message: String(err) };
  const details: ErrorDetails = { name: err.name, message: err.message };
  if (err.stack) details.stack = err.stack;
  return details;
}
