import { addDays } from "@clean-exit/shared";
import { Check, ListChecks } from "lucide-react";
import { useId, useState } from "react";
import { Banner, Button, Dialog, EmptyState, focusRing, TaskRow } from "../ui";
import { ADDABLE_LIBRARY_TASKS, MOVING_DAY, SKETCH_TODAY } from "./fixtures";
import {
  filterByOrigin,
  formatDate,
  formatDue,
  groupByWeek,
  plural,
  snoozedDate,
  type SketchTask,
  type TaskOrigin,
} from "./model";
import { PhaseBadge } from "../move/phase-badge";
import { Screen, useSamplePlan } from "./screen";
import { ErrorState, LoadingState, OfflineBanner, type SketchState } from "./states";

const ORIGIN_LABELS: Record<TaskOrigin, string> = {
  core: "Core",
  rule: "From your answers",
  library: "From the library",
  custom: "Your own",
};

const SNOOZE_DAYS = 3;

/** Plan: every Task, grouped by week, with its why line and what the Renter can do with it. */
export function PlanSketch({ state }: { state: SketchState }) {
  if (state === "empty") {
    return (
      <Screen title="Your plan">
        <EmptyState
          icon={ListChecks}
          tone="violet"
          title="Your plan appears once you set up your move"
          action={<Button>Set up my move</Button>}
        >
          Answer the lease questions too, and every date in it will match your lease.
        </EmptyState>
      </Screen>
    );
  }
  if (state === "loading" || state === "error") {
    return (
      <Screen title="Your plan">
        {state === "loading" ? (
          <LoadingState what="your plan" />
        ) : (
          <ErrorState>We couldn't load your plan. Check your connection and try again.</ErrorState>
        )}
      </Screen>
    );
  }
  return <ReadyPlan offline={state === "offline"} />;
}

function ReadyPlan({ offline }: { offline: boolean }) {
  const plan = useSamplePlan();
  const [origins, setOrigins] = useState<Set<TaskOrigin>>(new Set());
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [showChange, setShowChange] = useState(true);
  const id = useId();

  const doneCount = plan.tasks.filter((t) => t.status === "done").length;
  const groups = groupByWeek(filterByOrigin(plan.tasks, origins), MOVING_DAY);

  function toggleOrigin(origin: TaskOrigin) {
    setOrigins((current) => {
      const next = new Set(current);
      if (next.has(origin)) next.delete(origin);
      else next.add(origin);
      return next;
    });
  }

  function addFromLibrary(templateId: string) {
    const t = ADDABLE_LIBRARY_TASKS.find((x) => x.id === templateId);
    if (!t) return;
    plan.add({
      id: t.id,
      title: t.title,
      why: t.why,
      dueDate: addDays(MOVING_DAY, t.offsetDays),
      optional: true,
      origin: "library",
      status: "open",
    });
  }

  const added = new Set(plan.tasks.map((t) => t.id));

  return (
    <Screen title="Your plan" intro={`${doneCount} of ${plan.tasks.length} tasks done`}>
      {offline && (
        <OfflineBanner>You can still check things off. They sync when you're back.</OfflineBanner>
      )}
      {showChange && (
        <Banner
          tone="info"
          action={
            <Button variant="quiet" onClick={() => setShowChange(false)}>
              Got it
            </Button>
          }
        >
          1 updated task. You changed your notice period, so "Give your landlord written notice" is
          now due {formatDate("2027-05-01")}.
        </Banner>
      )}

      <div className="flex flex-col gap-4 @3xl:flex-row @3xl:items-end @3xl:justify-between">
        <div role="group" aria-labelledby={`${id}-filter`}>
          <p id={`${id}-filter`} className="mb-2 text-sm font-medium">
            Show
          </p>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(ORIGIN_LABELS) as TaskOrigin[]).map((origin) => {
              const on = origins.has(origin);
              return (
                <button
                  key={origin}
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggleOrigin(origin)}
                  className={`inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 text-sm ${focusRing} ${
                    on
                      ? "border-accent bg-accent-soft font-medium text-ink"
                      : "border-line-strong bg-surface text-ink"
                  }`}
                >
                  {on && <Check aria-hidden="true" className="size-4" />}
                  {ORIGIN_LABELS[origin]}
                </button>
              );
            })}
          </div>
        </div>
        <Button variant="secondary" onClick={() => setLibraryOpen(true)}>
          Add from library
        </Button>
      </div>

      {groups.length === 0 ? (
        <p className="text-ink-muted">No tasks match. Turn a filter off to see more.</p>
      ) : (
        groups.map((group) => (
          <section key={group.label} aria-label={group.label}>
            <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1">
              <h3 className="text-lg font-semibold">{group.label}</h3>
              <PhaseBadge phase={group.phase} />
            </div>
            <ul className="space-y-3">
              {group.tasks.map((t) => (
                <li key={t.id}>
                  <PlanTask task={t} plan={plan} />
                </li>
              ))}
            </ul>
          </section>
        ))
      )}

      <Dialog
        open={libraryOpen}
        onClose={() => setLibraryOpen(false)}
        title="Add from the library"
        actions={<Button onClick={() => setLibraryOpen(false)}>Done</Button>}
      >
        <ul className="space-y-3">
          {ADDABLE_LIBRARY_TASKS.map((t) => (
            <li key={t.id} className="flex items-start justify-between gap-3">
              <div>
                <p className="font-medium text-ink">{t.title}</p>
                <p>{t.why}</p>
              </div>
              <Button
                variant="secondary"
                disabled={added.has(t.id)}
                aria-label={`${added.has(t.id) ? "Added" : "Add"} ${t.title}`}
                onClick={() => addFromLibrary(t.id)}
              >
                {added.has(t.id) ? "Added" : "Add"}
              </Button>
            </li>
          ))}
        </ul>
      </Dialog>
    </Screen>
  );
}

function PlanTask({ task, plan }: { task: SketchTask; plan: ReturnType<typeof useSamplePlan> }) {
  const skipped = task.status === "skipped";
  // Each button's name includes the task, so a screen reader's list of buttons makes sense.
  const named = (action: string) => ({ "aria-label": `${action} ${task.title}` });
  const snooze = `Snooze ${plural(SNOOZE_DAYS, "day")}`;
  return (
    <TaskRow
      title={task.title}
      why={task.optional ? `Optional. ${task.why}` : task.why}
      due={
        task.status === "done"
          ? "Done"
          : skipped
            ? "Skipped"
            : formatDue(task.dueDate, SKETCH_TODAY)
      }
      done={task.status === "done"}
      onDoneChange={(done) => plan.setStatus(task.id, done ? "done" : "open")}
      actions={
        task.status === "done" ? undefined : skipped ? (
          <Button
            variant="quiet"
            {...named("Undo skip")}
            onClick={() => plan.setStatus(task.id, "open")}
          >
            Undo skip
          </Button>
        ) : (
          <>
            <Button
              variant="quiet"
              {...named("Skip")}
              onClick={() => plan.setStatus(task.id, "skipped")}
            >
              Skip
            </Button>
            <Button
              variant="quiet"
              {...named(snooze)}
              onClick={() =>
                plan.update(task.id, {
                  dueDate: snoozedDate(task.dueDate, SKETCH_TODAY, SNOOZE_DAYS),
                })
              }
            >
              {snooze}
            </Button>
          </>
        )
      }
    />
  );
}
