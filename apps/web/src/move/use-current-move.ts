import { useQuery } from "@tanstack/react-query";
import type { MoveSummary } from "@clean-exit/shared";
import { fetchMoves } from "./api";

/** The Move whose Plan and lease to show: the next one still to happen, else the latest. */
export function currentMove<T extends Pick<MoveSummary, "status" | "movingDay">>(
  moves: readonly T[],
): T | undefined {
  const sorted = [...moves].sort((a, b) => a.movingDay.localeCompare(b.movingDay));
  return sorted.find((m) => m.status !== "closed") ?? sorted.at(-1);
}

/** Loads the signed-in Renter's Moves and picks the current one. */
export function useCurrentMove() {
  const moves = useQuery({ queryKey: ["moves"], queryFn: fetchMoves });
  return { moves, move: moves.data ? currentMove(moves.data.moves) : undefined };
}
