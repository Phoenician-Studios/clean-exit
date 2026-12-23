import type { MoveSummary, PlanResponse } from "@clean-exit/shared";
import { useQuery } from "@tanstack/react-query";
import { Home } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";
import { SignedOut } from "../account/signed-out";
import { isSignedOut } from "../api";
import { MOVE_PARAM, useChosenMove, useMoveLink } from "../move/use-current-move";
import { fetchPlan } from "../plan/api";
import { planQueryKey } from "../plan/query-keys";
import { useRenterToday } from "../plan/use-renter-today";
import { buttonClass, Card, EmptyState, LoadFailed, LoadingState } from "../ui";
import { formatDate } from "../ui/format";
import { fetchDeposit, depositQueryKey } from "./api";
import { Countdown } from "./countdown";
import { DepositCard } from "./deposit-card";
import { TodayTasks } from "./today-tasks";

/**
 * Today, the home screen: how long is left until Moving Day and what to do next. Once the
 * Renter has moved out it shows where the Deposit stands instead. `?move=<id>` picks one of
 * the Renter's other Moves.
 */
export function TodayScreen() {
  const { moves, move } = useChosenMove();
  const plan = useQuery({
    queryKey: planQueryKey(move?.id ?? ""),
    queryFn: () => fetchPlan(move!.id),
    enabled: move !== undefined,
  });

  let content: ReactNode;
  if (isSignedOut(moves.error) || isSignedOut(plan.error)) {
    content = <SignedOut what="today's tasks" />;
  } else if (move && plan.data) {
    content = (
      <TodayView
        move={move}
        plan={plan.data}
        otherMoves={moves.data!.moves.filter((m) => m.id !== move.id)}
      />
    );
  } else if (moves.isError || plan.isError) {
    content = (
      <LoadFailed onRetry={() => void (moves.isError ? moves.refetch() : plan.refetch())}>
        We couldn't load today's tasks. Check your connection and try again.
      </LoadFailed>
    );
  } else if (moves.isPending || (move && plan.isPending)) {
    content = <LoadingState what="today's tasks" />;
  } else {
    content = (
      <EmptyState icon={Home} tone="coral" title="Set up your move to get your plan">
        Tell us where you're moving from and when, and you'll see what to do each day.
      </EmptyState>
    );
  }

  return (
    <main className="@container mx-auto max-w-5xl space-y-6 p-4 md:p-8">
      <h1 className="text-2xl font-semibold md:text-3xl">Today</h1>
      {content}
    </main>
  );
}

function TodayView({
  move,
  plan,
  otherMoves,
}: {
  move: MoveSummary;
  plan: PlanResponse;
  otherMoves: MoveSummary[];
}) {
  const today = useRenterToday(plan.timeZone);
  const linkTo = useMoveLink();
  const movedOut = move.status !== "planning";

  return (
    <div className="space-y-6">
      <p className="text-ink-muted">{formatDate(today)}</p>
      <Countdown movingDay={plan.movingDay} today={today} />
      <div className="grid gap-6 @3xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        {movedOut ? (
          <MovedOut moveId={move.id} today={today} />
        ) : (
          <TodayTasks plan={plan} today={today} />
        )}
        <div className="space-y-6">
          <Card title="Your move">
            <div className="flex flex-col items-start gap-2">
              <Link to={linkTo("/plan")} className={buttonClass("secondary")}>
                See your whole plan
              </Link>
              <Link to={linkTo("/letters")} className={buttonClass("quiet")}>
                Write your letters
              </Link>
              {!movedOut && (
                <Link to={linkTo("/lease")} className={buttonClass("quiet")}>
                  Answer the lease questions
                </Link>
              )}
            </div>
          </Card>
          {/* The Reminders lane puts its opt-in card here. */}
          {otherMoves.length > 0 && <OtherMoves moves={otherMoves} />}
        </div>
      </div>
    </div>
  );
}

/** After Moving Day: the Deposit's status instead of Tasks. */
function MovedOut({ moveId, today }: { moveId: string; today: string }) {
  const deposit = useQuery({
    queryKey: depositQueryKey(moveId),
    queryFn: () => fetchDeposit(moveId),
  });
  if (deposit.isError) {
    return (
      <LoadFailed onRetry={() => void deposit.refetch()}>
        We couldn't load your Deposit. Check your connection and try again.
      </LoadFailed>
    );
  }
  if (deposit.isPending) return <LoadingState what="your Deposit" />;
  return <DepositCard deposit={deposit.data.deposit} today={today} />;
}

function OtherMoves({ moves }: { moves: MoveSummary[] }) {
  return (
    <nav aria-label="Your other moves">
      <Card title="Your other moves">
        <ul className="space-y-2">
          {moves.map((m) => (
            <li key={m.id}>
              <Link
                to={`/?${new URLSearchParams({ [MOVE_PARAM]: m.id }).toString()}`}
                className={buttonClass("quiet")}
              >
                Move on {formatDate(m.movingDay)}
              </Link>
            </li>
          ))}
        </ul>
      </Card>
    </nav>
  );
}
