import { useQuery } from "@tanstack/react-query";
import type { MoveSummary } from "@clean-exit/shared";
import { fetchMoves } from "./api";

/**
 * The Move whose Plan and lease to show: the one the Renter chose, if they have it, else the
 * next one still to happen, else the latest.
 */
export function currentMove<T extends Pick<MoveSummary, "id" | "status" | "movingDay">>(
  moves: readonly T[],
  chosenId?: string | null,
): T | undefined {
  const chosen = chosenId ? moves.find((m) => m.id === chosenId) : undefined;
  if (chosen) return chosen;
  const sorted = [...moves].sort((a, b) => a.movingDay.localeCompare(b.movingDay));
  return sorted.find((m) => m.status !== "closed") ?? sorted.at(-1);
}

/** Loads the signed-in Renter's Moves and picks the current one, or the one they chose. */
export function useCurrentMove(chosenId?: string | null) {
  const moves = useQuery({ queryKey: ["moves"], queryFn: fetchMoves });
  return { moves, move: moves.data ? currentMove(moves.data.moves, chosenId) : undefined };
}
