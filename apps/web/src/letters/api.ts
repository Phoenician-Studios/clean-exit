import {
  LettersResponse,
  MarkLetterSentResponse,
  type MarkLetterSentRequest,
} from "@clean-exit/shared";
import { send } from "../api";

export const lettersQueryKey = (moveId: string) => ["letters", moveId] as const;

export function fetchLetters(moveId: string): Promise<LettersResponse> {
  return send(`/moves/${encodeURIComponent(moveId)}/letters`, LettersResponse);
}

export function markLetterSent(
  moveId: string,
  request: MarkLetterSentRequest,
): Promise<MarkLetterSentResponse> {
  return send(`/moves/${encodeURIComponent(moveId)}/letters`, MarkLetterSentResponse, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(request),
  });
}
