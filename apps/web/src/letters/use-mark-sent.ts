import { useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import type { MarkLetterSentRequest, MarkLetterSentResponse } from "@clean-exit/shared";
import { planQueryKey } from "../plan/query-keys";
import { lettersQueryKey, markLetterSent } from "./api";

/**
 * Records a letter as sent. A second press while the first is saving does nothing, and the
 * Plan and letters refresh afterwards, since sending can check a Task off.
 */
export function useMarkSent(moveId: string) {
  const queryClient = useQueryClient();
  const inFlight = useRef(false);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const [saved, setSaved] = useState<MarkLetterSentResponse | null>(null);

  async function markSent(request: MarkLetterSentRequest) {
    if (inFlight.current) return;
    inFlight.current = true;
    setSaving(true);
    setFailed(false);
    setSaved(null);
    try {
      const result = await markLetterSent(moveId, request);
      setSaved(result);
      void queryClient.invalidateQueries({ queryKey: lettersQueryKey(moveId) });
      void queryClient.invalidateQueries({ queryKey: planQueryKey(moveId) });
    } catch {
      setFailed(true);
    } finally {
      inFlight.current = false;
      setSaving(false);
    }
  }

  return { markSent, saving, failed, saved, clearSaved: () => setSaved(null) };
}
