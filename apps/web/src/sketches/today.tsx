import { daysBetween } from "@clean-exit/shared";
import { BellRing, Home } from "lucide-react";
import { useId } from "react";
import { Button, Card, EmptyState, TaskRow } from "../ui";
import { DEPOSIT_RETURN_DAYS, MOVING_DAY, SAMPLE_DEPOSIT, SKETCH_TODAY } from "./fixtures";
import {
  countdownLabel,
  formatDate,
  formatDue,
  formatMoney,
  phaseFor,
  todayTasks,
  type SketchTask,
  type TaskStatus,
} from "./model";
import { Screen, useSamplePlan } from "./screen";
import { ErrorState, LoadingState, OfflineBanner, type SketchState } from "./states";

/** Today: how long is left and what to do next. The home screen after sign-in. */
export function TodaySketch({ state }: { state: SketchState }) {
  const plan = useSamplePlan();
  const daysLeft = daysBetween(SKETCH_TODAY, MOVING_DAY);

  if (state === "empty") {
    return (
      <Screen title="Today">
        <EmptyState
          icon={Home}
          title="Set up your move to get your plan"
          action={<Button>Set up my move</Button>}
        >
          Tell us your old home and Moving Day. It takes under a minute, and your plan is ready
          straight away.
        </EmptyState>
      </Screen>
    );
  }

  return (
    <Screen
      title="Today"
      intro={state === "loading" || state === "error" ? undefined : formatDate(SKETCH_TODAY)}
    >
      {state === "loading" && <LoadingState what="today's tasks" />}
      {state === "error" && (
        <ErrorState>We couldn't load your plan. Check your connection and try again.</ErrorState>
      )}
      {state === "offline" && (
        <OfflineBanner>You can still check things off. They sync when you're back.</OfflineBanner>
      )}
      {(state === "ready" || state === "offline") && (
        <>
          <Countdown daysLeft={daysLeft} />
          <div className="grid gap-6 @3xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            <TaskLists tasks={plan.tasks} onStatus={plan.setStatus} />
            <div className="space-y-6">
              <Card title="Deposit">
                <p className="text-2xl font-semibold">
                  {SAMPLE_DEPOSIT.amountCents === null
                    ? "Amount not stated"
                    : formatMoney(SAMPLE_DEPOSIT.amountCents)}
                </p>
                <p className="mt-1 text-sm text-ink-muted">
                  Your landlord has {DEPOSIT_RETURN_DAYS} days to return it once you hand back the
                  keys on {formatDate(MOVING_DAY)}.
                </p>
              </Card>
              <Card title="Reminders">
                <div className="flex items-start gap-3">
                  <BellRing aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-accent" />
                  <p className="text-sm">
                    Get an email the day before each task is due, and a short summary every Monday.
                  </p>
                </div>
                <div className="mt-4 flex flex-wrap gap-3">
                  <Button>Turn on reminders</Button>
                  <Button variant="quiet">Not now</Button>
                </div>
              </Card>
            </div>
          </div>
        </>
      )}
    </Screen>
  );
}

function Countdown({ daysLeft }: { daysLeft: number }) {
  return (
    <div className="rounded-card bg-accent p-6 text-on-accent">
      <p className="text-3xl font-semibold @3xl:text-4xl">{countdownLabel(daysLeft)}</p>
      <p className="mt-1">
        Moving Day is {formatDate(MOVING_DAY)}. Phase: {phaseFor(daysLeft)}.
      </p>
    </div>
  );
}

function TaskLists({
  tasks,
  onStatus,
}: {
  tasks: SketchTask[];
  onStatus: (id: string, status: TaskStatus) => void;
}) {
  const id = useId();
  const { overdue, next } = todayTasks(tasks, SKETCH_TODAY);
  const row = (t: SketchTask) => (
    <li key={t.id}>
      <TaskRow
        title={t.title}
        why={t.why}
        due={formatDue(t.dueDate, SKETCH_TODAY)}
        done={false}
        onDoneChange={(done) => onStatus(t.id, done ? "done" : "open")}
      />
    </li>
  );

  return (
    <div className="space-y-6">
      {overdue.length > 0 && (
        <section aria-labelledby={`${id}-overdue`}>
          <h3 id={`${id}-overdue`} className="mb-3 text-lg font-semibold">
            Overdue
          </h3>
          <ul className="space-y-3">{overdue.map(row)}</ul>
        </section>
      )}
      <section aria-labelledby={`${id}-next`}>
        <h3 id={`${id}-next`} className="mb-3 text-lg font-semibold">
          Next up
        </h3>
        {next.length === 0 ? (
          <p className="text-ink-muted">Nothing else is due before Moving Day. Nice work.</p>
        ) : (
          <ul className="space-y-3">{next.map(row)}</ul>
        )}
      </section>
    </div>
  );
}
