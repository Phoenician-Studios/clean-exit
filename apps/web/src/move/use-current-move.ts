import { useQuery } from "@tanstack/react-query";
import { useCallback } from "react";
import { useSearchParams } from "react-router";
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

/** The param that names the Move the Renter chose, kept as they go from screen to screen. */
export const MOVE_PARAM = "move";

/** The current Move, or the one the Renter chose with ?move=<id>. */
export function useChosenMove() {
  const [params] = useSearchParams();
  return useCurrentMove(params.get(MOVE_PARAM));
}

/** Builds links between screens that keep the Move the Renter chose, if they chose one. */
export function useMoveLink(): (path: string) => string {
  const [params] = useSearchParams();
  const chosenId = params.get(MOVE_PARAM);
  return useCallback(
    (path: string) =>
      chosenId ? `${path}?${new URLSearchParams({ [MOVE_PARAM]: chosenId }).toString()}` : path,
    [chosenId],
  );
}
