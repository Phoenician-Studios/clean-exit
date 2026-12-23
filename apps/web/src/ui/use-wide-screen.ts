import { useSyncExternalStore } from "react";

/** The width, 48rem, from which screens switch to their desktop layout (Tailwind's md). */
const WIDE_QUERY = "(min-width: 48rem)";

function subscribe(onChange: () => void): () => void {
  const query = window.matchMedia?.(WIDE_QUERY);
  query?.addEventListener("change", onChange);
  return () => query?.removeEventListener("change", onChange);
}

/**
 * True on a desktop-width window, for layouts that differ in structure and not only in
 * styling. Where matchMedia isn't available, it assumes a wide screen.
 */
export function useWideScreen(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia?.(WIDE_QUERY).matches ?? true,
    () => true,
  );
}
