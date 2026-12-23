import { Banner } from "./banner";
import { Button } from "./button";

/** Shown in place of a screen's content when it couldn't load, with a way to try again. */
export function LoadFailed({ children, onRetry }: { children: string; onRetry: () => void }) {
  return (
    <div role="alert">
      <Banner
        tone="danger"
        action={
          <Button variant="secondary" onClick={onRetry}>
            Try again
          </Button>
        }
      >
        {children}
      </Banner>
    </div>
  );
}
