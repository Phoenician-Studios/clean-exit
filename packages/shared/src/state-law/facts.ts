import type { StateFact, StateFactKey } from "./fact";
import { TEXAS_FACTS } from "./texas";

/** Every State Fact Clean Exit knows. Add a state by adding its list here. */
export const STATE_FACTS: readonly StateFact[] = [...TEXAS_FACTS];

/** The fact for one state and key, or undefined when that state has none yet. */
export function factFor<K extends StateFactKey>(
  state: string,
  key: K,
  facts: readonly StateFact[] = STATE_FACTS,
): Extract<StateFact, { key: K }> | undefined {
  return facts.find((f): f is Extract<StateFact, { key: K }> => f.state === state && f.key === key);
}
