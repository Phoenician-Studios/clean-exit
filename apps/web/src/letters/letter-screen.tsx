import { LetterKind } from "@clean-exit/shared";
import { useQuery } from "@tanstack/react-query";
import { Mail } from "lucide-react";
import type { ReactNode } from "react";
import { Link, useParams } from "react-router";
import { SignedOut } from "../account/signed-out";
import { isSignedOut } from "../api";
import { useChosenMove, useMoveLink } from "../move/use-current-move";
import { buttonClass, EmptyState, LoadFailed, LoadingState } from "../ui";
import { fetchLetters, lettersQueryKey } from "./api";
import { LetterEditor } from "./letter-editor";

/** One letter at /letters/:kind, filled in from the Move. */
export function LetterScreen() {
  const kind = LetterKind.safeParse(useParams().kind);
  const { moves, move } = useChosenMove();
  const linkTo = useMoveLink();
  const letters = useQuery({
    queryKey: lettersQueryKey(move?.id ?? ""),
    queryFn: () => fetchLetters(move!.id),
    enabled: move !== undefined,
  });
  const template = kind.success
    ? letters.data?.templates.find((t) => t.kind === kind.data)
    : undefined;

  let content: ReactNode;
  if (isSignedOut(moves.error) || isSignedOut(letters.error)) {
    content = <SignedOut what="your letters" />;
  } else if (move && letters.data && template) {
    // Keyed by template version, so new wording starts a fresh letter.
    content = (
      <LetterEditor
        key={`${template.kind}-${template.version}`}
        moveId={move.id}
        template={template}
        details={letters.data.details}
      />
    );
  } else if (moves.isError || letters.isError) {
    content = (
      <LoadFailed onRetry={() => void (moves.isError ? moves.refetch() : letters.refetch())}>
        We couldn't load this letter. Check your connection and try again.
      </LoadFailed>
    );
  } else if (moves.isPending || (move && letters.isPending)) {
    content = <LoadingState what="your letter" />;
  } else {
    content = (
      <EmptyState
        icon={Mail}
        tone="sky"
        title={move ? "We don't have that letter" : "Set up your move first"}
      >
        {move
          ? "Pick one of your letters from the list."
          : "Your letters fill in your addresses and dates from your Move."}
      </EmptyState>
    );
  }

  return (
    <main className="@container mx-auto max-w-5xl space-y-6 p-4 md:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold md:text-3xl">{template?.title ?? "Letter"}</h1>
        <Link to={linkTo("/letters")} className={buttonClass("quiet")}>
          All letters
        </Link>
      </div>
      {content}
    </main>
  );
}
