import { Banner, Button } from "../ui";

/** The states every screen sketch can show. "ready" is the screen with sample data. */
export const SKETCH_STATES = ["ready", "empty", "loading", "offline", "error"] as const;
export type SketchState = (typeof SKETCH_STATES)[number];

/**
 * Placeholder blocks while a screen loads. Announced once as a status, and the blocks
 * only pulse when the Renter hasn't asked for reduced motion.
 */
export function LoadingState({ what }: { what: string }) {
  return (
    <div role="status" aria-busy="true" className="space-y-3">
      <span className="sr-only">Loading {what}</span>
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          aria-hidden="true"
          className="h-16 rounded-control bg-surface-muted motion-safe:animate-pulse"
        />
      ))}
    </div>
  );
}

/** Shown above the content when the device is offline. The content stays usable. */
export function OfflineBanner({ children }: { children: string }) {
  return (
    <div aria-live="polite">
      <Banner tone="warning">You're offline. {children}</Banner>
    </div>
  );
}

/** Shown in place of the content when it couldn't be loaded or saved. */
export function ErrorState({ children }: { children: string }) {
  return (
    <div role="alert">
      <Banner tone="danger" action={<Button variant="secondary">Try again</Button>}>
        {children}
      </Banner>
    </div>
  );
}
