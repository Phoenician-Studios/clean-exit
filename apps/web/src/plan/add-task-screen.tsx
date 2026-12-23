import type { LibraryResponse } from "@clean-exit/shared";
import { useQuery } from "@tanstack/react-query";
import { ListPlus } from "lucide-react";
import type { ReactNode } from "react";
import { Link, useNavigate } from "react-router";
import { SignedOut } from "../account/signed-out";
import { isSignedOut } from "../api";
import { useChosenMove, useMoveLink } from "../move/use-current-move";
import { Banner, buttonClass, Card, EmptyState, LoadFailed, LoadingState } from "../ui";
import { groupOffers } from "./add-task";
import { fetchLibrary } from "./api";
import { LibraryOfferItem } from "./library-offer-item";
import { libraryQueryKey } from "./query-keys";
import { TaskFieldsForm } from "./task-fields-form";
import { useAddTask } from "./use-add-task";
import { useRenterToday } from "./use-renter-today";

/** Adds a Task to the Plan: one the Renter writes, or one from the library. */
export function AddTaskScreen() {
  const { moves, move } = useChosenMove();
  const linkTo = useMoveLink();
  const library = useQuery({
    queryKey: libraryQueryKey(move?.id ?? ""),
    queryFn: () => fetchLibrary(move!.id),
    enabled: move !== undefined,
  });

  let content: ReactNode;
  if (isSignedOut(moves.error) || isSignedOut(library.error)) {
    content = <SignedOut what="your plan" />;
  } else if (library.data && move) {
    // Cached data stays on screen even if a refresh fails, so nothing typed is lost.
    content = <AddTaskForms moveId={move.id} library={library.data} />;
  } else if (moves.isError || library.isError) {
    content = (
      <LoadFailed onRetry={() => void (moves.isError ? moves.refetch() : library.refetch())}>
        We couldn't load the task library. Check your connection and try again.
      </LoadFailed>
    );
  } else if (moves.isPending || (move && library.isPending)) {
    content = <LoadingState what="the task library" />;
  } else {
    content = (
      <EmptyState icon={ListPlus} tone="violet" title="Set up your move first">
        Tasks are dated from your Moving Day, so tell us when you're moving before adding any.
      </EmptyState>
    );
  }

  return (
    <main className="mx-auto max-w-3xl space-y-6 p-4 md:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold md:text-3xl">Add a task</h1>
        <Link to={linkTo("/plan")} className={buttonClass("quiet")}>
          Back to your plan
        </Link>
      </div>
      {content}
    </main>
  );
}

function AddTaskForms({ moveId, library }: { moveId: string; library: LibraryResponse }) {
  const navigate = useNavigate();
  const linkTo = useMoveLink();
  const today = useRenterToday(library.timeZone);
  const { add, saving, failed } = useAddTask(moveId);
  const groups = groupOffers(library.tasks);

  return (
    <div className="@container space-y-6">
      <Card title="Write your own">
        <div className="space-y-4">
          {failed === "custom" && (
            <div aria-live="polite">
              <Banner tone="danger">
                We couldn't add your task. Check your connection and try again.
              </Banner>
            </div>
          )}
          <TaskFieldsForm
            initial={{ title: "", dueDate: "", notes: "" }}
            today={today}
            submitLabel="Add task"
            busy={saving.has("custom")}
            onSubmit={async (fields) => {
              const added = await add({ kind: "custom", ...fields });
              if (added) void navigate(linkTo("/plan"));
            }}
          />
        </div>
      </Card>
      <Card title="From the library">
        <p className="mb-4 text-sm text-ink-muted">
          Tasks that only some moves need. Each date is a suggestion for your Move; change it if
          another day suits you.
        </p>
        {groups.length === 0 ? (
          <p className="text-sm text-ink-muted">The library is empty right now.</p>
        ) : (
          <div className="space-y-6">
            {groups.map((group) => (
              <section key={group.category} aria-labelledby={`library-${group.category}`}>
                <h3 id={`library-${group.category}`} className="mb-3 font-semibold">
                  {group.label}
                </h3>
                <ul className="space-y-4">
                  {group.offers.map((offer) => (
                    <LibraryOfferItem
                      key={offer.templateId}
                      offer={offer}
                      today={today}
                      saving={saving.has(offer.templateId)}
                      failed={failed === offer.templateId}
                      onAdd={(dueDate) =>
                        void add({ kind: "library", templateId: offer.templateId, dueDate })
                      }
                    />
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
