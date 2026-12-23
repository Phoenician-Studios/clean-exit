/**
 * Placeholder blocks while a screen loads. Announced once as a status, and the blocks only
 * pulse when the Renter hasn't asked for reduced motion.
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
