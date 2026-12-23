import { useQuery } from "@tanstack/react-query";
import { Mail } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";
import { SignedOut } from "../account/signed-out";
import { isSignedOut } from "../api";
import { useChosenMove, useMoveLink } from "../move/use-current-move";
import { buttonClass, Card, EmptyState, LoadFailed, LoadingState } from "../ui";
import { formatDate } from "../ui/format";
import { fetchLetters, lettersQueryKey } from "./api";
import { lastSent } from "./model";

/** The letters a Renter can send for their Move, and which they've sent. */
export function LettersScreen() {
  const { moves, move } = useChosenMove();
  const linkTo = useMoveLink();
  const letters = useQuery({
    queryKey: lettersQueryKey(move?.id ?? ""),
    queryFn: () => fetchLetters(move!.id),
    enabled: move !== undefined,
  });

  let content: ReactNode;
  if (isSignedOut(moves.error) || isSignedOut(letters.error)) {
    content = <SignedOut what="your letters" />;
  } else if (moves.isError || letters.isError) {
    content = (
      <LoadFailed onRetry={() => void (moves.isError ? moves.refetch() : letters.refetch())}>
        We couldn't load your letters. Check your connection and try again.
      </LoadFailed>
    );
  } else if (moves.isPending || (move && letters.isPending)) {
    content = <LoadingState what="your letters" />;
  } else if (!letters.data) {
    content = (
      <EmptyState icon={Mail} tone="sky" title="Set up your move first">
        Your letters fill in your addresses and dates from your Move.
      </EmptyState>
    );
  } else {
    const { templates, sent } = letters.data;
    content = (
      <ul className="grid gap-4 @3xl:grid-cols-3">
        {templates.map((template) => {
          const last = lastSent(sent, template.kind);
          return (
            <li key={template.kind}>
              <Card title={template.title} icon={Mail} tone="sky" className="h-full">
                <p className="mb-4 text-sm text-ink-muted">
                  {last ? `Sent on ${formatDate(last.sentOn)}` : "Not sent yet"}
                </p>
                <Link
                  to={linkTo(`/letters/${template.kind}`)}
                  className={buttonClass(last ? "secondary" : "primary")}
                  aria-label={`${last ? "Write again" : "Write"}: ${template.title}`}
                >
                  {last ? "Write again" : "Write"}
                </Link>
              </Card>
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <main className="@container mx-auto max-w-5xl space-y-6 p-4 md:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold md:text-3xl">Letters</h1>
        <Link to={linkTo("/plan")} className={buttonClass("quiet")}>
          Back to your plan
        </Link>
      </div>
      <p className="text-ink-muted">
        Each letter is filled in with your details. Change anything you like, then copy it, save it
        as a PDF or open it in your mail app.
      </p>
      {content}
    </main>
  );
}
