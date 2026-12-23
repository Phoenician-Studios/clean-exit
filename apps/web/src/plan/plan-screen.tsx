import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ListChecks, LogIn } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Banner, Button, EmptyState } from "../ui";
import { isSignedOut } from "../api";
import { fetchMoves, fetchPlan, signInAsTestRenter } from "./api";
import { currentMove, localToday } from "./model";
import { PlanView } from "./plan-view";
import { planQueryKey, useTaskChanges } from "./use-task-changes";

/** The Plan screen: loads the Renter's current Move and shows its Plan. */
export function PlanScreen() {
  const [today] = useState(() => localToday());
  const moves = useQuery({ queryKey: ["moves"], queryFn: fetchMoves });
  const move = moves.data ? currentMove(moves.data.moves) : undefined;
  const plan = useQuery({
    queryKey: planQueryKey(move?.id ?? ""),
    queryFn: () => fetchPlan(move!.id),
    enabled: move !== undefined,
  });
  const changes = useTaskChanges(move?.id ?? "");

  let content: ReactNode;
  if (isSignedOut(moves.error) || isSignedOut(plan.error)) {
    content = <SignedOut onSignedIn={() => moves.refetch()} />;
  } else if (moves.isError || plan.isError) {
    content = (
      <LoadFailed
        onRetry={() => {
          if (moves.isError) void moves.refetch();
          else void plan.refetch();
        }}
      />
    );
  } else if (moves.isPending || (move && plan.isPending)) {
    content = <Loading />;
  } else if (!move) {
    content = (
      <EmptyState
        icon={ListChecks}
        tone="violet"
        title="Your plan appears once you set up your move"
      >
        Tell us where you're moving from and when, and every Task will be dated for you.
      </EmptyState>
    );
  } else if (plan.data && plan.data.tasks.length === 0) {
    content = (
      <EmptyState icon={ListChecks} tone="violet" title="Your plan has no tasks yet">
        Answer the lease questions and your tasks will appear here.
      </EmptyState>
    );
  } else if (plan.data) {
    content = (
      <PlanView
        plan={changes.withPending(plan.data)}
        today={today}
        saving={changes.saving}
        saveFailed={changes.failed}
        onDismissFailure={changes.dismissFailure}
        onChange={changes.save}
      />
    );
  }

  return (
    <main className="mx-auto max-w-3xl space-y-6 p-4 md:p-8">
      <h1 className="text-2xl font-semibold md:text-3xl">Your plan</h1>
      {content}
    </main>
  );
}

/** Placeholder blocks while the Plan loads, announced once as a status. */
function Loading() {
  return (
    <div role="status" aria-busy="true" className="space-y-3">
      <span className="sr-only">Loading your plan</span>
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

function LoadFailed({ onRetry }: { onRetry: () => void }) {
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
        We couldn't load your plan. Check your connection and try again.
      </Banner>
    </div>
  );
}

/**
 * Nobody is signed in. Real sign-in arrives with CE-32; until then, local development can
 * sign in as the seeded Renter.
 */
function SignedOut({ onSignedIn }: { onSignedIn: () => void }) {
  const queryClient = useQueryClient();
  const [failed, setFailed] = useState(false);

  async function signIn() {
    try {
      await signInAsTestRenter();
      queryClient.removeQueries({ queryKey: ["plan"] });
      onSignedIn();
    } catch {
      setFailed(true);
    }
  }

  return (
    <EmptyState
      icon={LogIn}
      title="Sign in to see your plan"
      action={
        import.meta.env.DEV ? (
          <Button onClick={() => void signIn()}>Sign in as the test Renter</Button>
        ) : undefined
      }
    >
      {failed
        ? "Test sign-in didn't work. Run pnpm db:reset so the test Renter exists."
        : "Your plan is saved to your account."}
    </EmptyState>
  );
}
