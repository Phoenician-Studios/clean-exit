import { useQuery } from "@tanstack/react-query";
import { ListChecks } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";
import { SignedOut } from "../account/signed-out";
import { isSignedOut } from "../api";
import { useChosenMove, useMoveLink } from "../move/use-current-move";
import { buttonClass, EmptyState, LoadFailed, LoadingState } from "../ui";
import { fetchPlan } from "./api";
import { PlanView } from "./plan-view";
import { planQueryKey } from "./query-keys";
import { useTaskChanges } from "./use-task-changes";

/** The Plan screen: loads the Renter's current Move and shows its Plan. */
export function PlanScreen() {
  const { moves, move } = useChosenMove();
  const linkTo = useMoveLink();
  const plan = useQuery({
    queryKey: planQueryKey(move?.id ?? ""),
    queryFn: () => fetchPlan(move!.id),
    enabled: move !== undefined,
  });
  const changes = useTaskChanges(move?.id ?? "");

  let content: ReactNode;
  if (isSignedOut(moves.error) || isSignedOut(plan.error)) {
    content = <SignedOut what="your plan" />;
  } else if (moves.isError || plan.isError) {
    content = (
      <LoadFailed onRetry={() => void (moves.isError ? moves.refetch() : plan.refetch())}>
        We couldn't load your plan. Check your connection and try again.
      </LoadFailed>
    );
  } else if (moves.isPending || (move && plan.isPending)) {
    content = <LoadingState what="your plan" />;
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
      <EmptyState
        icon={ListChecks}
        tone="violet"
        title="Your plan has no tasks yet"
        action={
          <Link to={linkTo("/plan/add")} className={buttonClass()}>
            Add a task
          </Link>
        }
      >
        Answer the lease questions and your tasks will appear here, or add your own.
      </EmptyState>
    );
  } else if (plan.data) {
    content = (
      <PlanView
        plan={changes.withPending(plan.data)}
        saving={changes.saving}
        saveFailed={changes.failed}
        onDismissFailure={changes.dismissFailure}
        onChange={changes.save}
        onDelete={changes.remove}
      />
    );
  }

  return (
    <main className="mx-auto max-w-3xl space-y-6 p-4 md:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold md:text-3xl">Your plan</h1>
        {move && plan.data && plan.data.tasks.length > 0 && (
          <div className="flex flex-wrap gap-3">
            <Link to={linkTo("/letters")} className={buttonClass("quiet")}>
              Letters
            </Link>
            <Link to={linkTo("/plan/add")} className={buttonClass("secondary")}>
              Add a task
            </Link>
          </div>
        )}
      </div>
      {content}
    </main>
  );
}
