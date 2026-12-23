import { localDate } from "@clean-exit/shared";
import { useCallback, useSyncExternalStore } from "react";

/** How often an open screen checks whether the date has changed. */
export const TODAY_CHECK_INTERVAL_MS = 60_000;

function subscribe(onChange: () => void): () => void {
  const timer = setInterval(onChange, TODAY_CHECK_INTERVAL_MS);
  // A tab in the background can skip timers, so check again as soon as it's back.
  document.addEventListener("visibilitychange", onChange);
  window.addEventListener("focus", onChange);
  return () => {
    clearInterval(timer);
    document.removeEventListener("visibilitychange", onChange);
    window.removeEventListener("focus", onChange);
  };
}

/**
 * Today's date in the Renter's time zone, the same date the API uses for what is overdue and
 * how early a Task can be snoozed to. It moves on at midnight there, even if the screen stays
 * open overnight.
 */
export function useRenterToday(timeZone: string): string {
  const today = useCallback(() => localDate(new Date(), timeZone), [timeZone]);
  return useSyncExternalStore(subscribe, today, today);
}
