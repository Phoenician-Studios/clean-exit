import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import type { LeaseAnswer, LeaseAnswersResponse } from "@clean-exit/shared";
import { leaseQueryKey, saveLeaseAnswers } from "./api";

/**
 * Saves Lease Answers and keeps the cached answers in step. While a save is running,
 * `saving` is true so the screen can lock its buttons; a second submit can't start.
 */
export function useLeaseSave(moveId: string) {
  const queryClient = useQueryClient();
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);

  async function save(answers: readonly LeaseAnswer[]): Promise<boolean> {
    if (saving) return false;
    setSaving(true);
    setFailed(false);
    try {
      const saved = await saveLeaseAnswers(moveId, answers);
      queryClient.setQueryData<LeaseAnswersResponse>(leaseQueryKey(moveId), saved);
      return true;
    } catch {
      setFailed(true);
      return false;
    } finally {
      setSaving(false);
    }
  }

  return { save, saving, failed };
}
