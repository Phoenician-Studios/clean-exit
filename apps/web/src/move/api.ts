import { MovesResponse } from "@clean-exit/shared";
import { send } from "../api";

export function fetchMoves(): Promise<MovesResponse> {
  return send("/moves", MovesResponse);
}
