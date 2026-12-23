import { describeError, log } from "../observability/log";

export type DatabaseReach = "reachable" | "unreachable";

/** Runs the cheapest possible query, for the health route. Logs why it failed, if it did. */
export async function pingDatabase(d1: D1Database): Promise<DatabaseReach> {
  try {
    await d1.prepare("SELECT 1").first();
    return "reachable";
  } catch (err) {
    log("error", { msg: "database ping failed", ...describeError(err) });
    return "unreachable";
  }
}
