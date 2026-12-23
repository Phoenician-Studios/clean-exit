import {
  LEASE_QUESTIONS,
  type LeaseAnswer,
  type LeaseQuestionKey,
  type SavedLeaseAnswer,
} from "@clean-exit/shared";
import { useQuery } from "@tanstack/react-query";
import { FileText } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Link } from "react-router";
import { SignedOut } from "../account/signed-out";
import { isSignedOut } from "../api";
import { useCurrentMove } from "../move/use-current-move";
import {
  Banner,
  Button,
  buttonClass,
  EmptyState,
  LoadFailed,
  LoadingState,
  useWideScreen,
} from "../ui";
import { fetchLeaseAnswers, leaseQueryKey } from "./api";
import { collectAnswers, currentDrafts, toAnswer, type Draft } from "./draft";
import { QuestionField } from "./question-field";
import { useLeaseSave } from "./use-lease-save";

type Drafts = Record<LeaseQuestionKey, Draft>;
type Errors = Partial<Record<LeaseQuestionKey, string>>;

/** The Lease Questions screen: six questions about the Renter's lease, any of them skippable. */
export function LeaseScreen() {
  const { moves, move } = useCurrentMove();
  const lease = useQuery({
    queryKey: leaseQueryKey(move?.id ?? ""),
    queryFn: () => fetchLeaseAnswers(move!.id),
    enabled: move !== undefined,
  });

  let content: ReactNode;
  if (isSignedOut(moves.error) || isSignedOut(lease.error)) {
    content = <SignedOut what="your lease questions" />;
  } else if (moves.isError || lease.isError) {
    content = (
      <LoadFailed onRetry={() => void (moves.isError ? moves.refetch() : lease.refetch())}>
        We couldn't load your lease questions. Check your connection and try again.
      </LoadFailed>
    );
  } else if (moves.isPending || (move && lease.isPending)) {
    content = <LoadingState what="your lease questions" />;
  } else if (!move) {
    content = (
      <EmptyState icon={FileText} tone="sun" title="Set up your move first">
        The lease questions belong to a move, so they come right after move setup.
      </EmptyState>
    );
  } else if (lease.data) {
    // Keyed by Move, so the drafts start again from that Move's saved answers.
    content = <LeaseQuestions key={move.id} moveId={move.id} saved={lease.data.answers} />;
  }

  return (
    <main className="mx-auto max-w-3xl space-y-6 p-4 md:p-8">
      <header className="space-y-2">
        <h1 className="text-2xl font-semibold md:text-3xl">Your lease</h1>
        <p className="text-ink-muted">
          Six quick questions, so every date in your plan matches your lease. Have your lease as a
          PDF? The{" "}
          <Link to="/lease-finder" className="text-accent underline underline-offset-4">
            lease finder
          </Link>{" "}
          shows the lines that answer each question, without the file leaving your device.
        </p>
      </header>
      {content}
    </main>
  );
}

function LeaseQuestions({ moveId, saved }: { moveId: string; saved: SavedLeaseAnswer[] }) {
  const wide = useWideScreen();
  // Only what the Renter has changed and not saved yet. Everything else comes from the
  // latest saved answers, so a background refresh updates the questions they haven't touched.
  const [edits, setEdits] = useState<Partial<Drafts>>({});
  const [errors, setErrors] = useState<Errors>({});
  const lease = useLeaseSave(moveId);
  const drafts = currentDrafts(LEASE_QUESTIONS, saved, edits);

  const setDraft = (key: LeaseQuestionKey, draft: Draft) => {
    setEdits((current) => ({ ...current, [key]: draft }));
    setErrors((current) => ({ ...current, [key]: undefined }));
  };

  async function save(answers: readonly LeaseAnswer[]): Promise<boolean> {
    const ok = await lease.save(answers);
    if (ok) {
      // Those questions now show what was saved, and follow later refreshes again.
      setEdits((current) => {
        const next = { ...current };
        for (const answer of answers) delete next[answer.question];
        return next;
      });
    }
    return ok;
  }

  const shared = {
    drafts,
    errors,
    setDraft,
    setErrors,
    save,
    saving: lease.saving,
    saveFailed: lease.failed,
  };
  return wide ? <AllQuestions {...shared} /> : <OneAtATime {...shared} />;
}

interface LayoutProps {
  drafts: Drafts;
  errors: Errors;
  setDraft: (key: LeaseQuestionKey, draft: Draft) => void;
  setErrors: (errors: Errors) => void;
  save: (answers: readonly LeaseAnswer[]) => Promise<boolean>;
  saving: boolean;
  saveFailed: boolean;
}

/** Desktop: every question on one page, saved together. */
function AllQuestions({
  drafts,
  errors,
  setDraft,
  setErrors,
  save,
  saving,
  saveFailed,
}: LayoutProps) {
  const [status, setStatus] = useState<"idle" | "saved" | "nothing">("idle");

  // "Saved" only describes the answers as they were sent, so any later change clears it.
  const change = (key: LeaseQuestionKey, draft: Draft) => {
    setStatus("idle");
    setDraft(key, draft);
  };

  async function submit(e: FormEvent) {
    e.preventDefault();
    const result = collectAnswers(LEASE_QUESTIONS, drafts);
    if (!result.ok) {
      setErrors(result.errors);
      setStatus("idle");
      return;
    }
    if (result.answers.length === 0) {
      setStatus("nothing");
      return;
    }
    setStatus((await save(result.answers)) ? "saved" : "idle");
  }

  return (
    <form onSubmit={(e) => void submit(e)} noValidate className="space-y-4">
      {/* Locked while saving, so nothing typed meanwhile is mistaken for saved. */}
      <fieldset disabled={saving} className="space-y-4">
        {LEASE_QUESTIONS.map((question) => (
          <QuestionField
            key={question.key}
            question={question}
            draft={drafts[question.key]}
            error={errors[question.key]}
            onChange={(draft) => change(question.key, draft)}
          />
        ))}
      </fieldset>
      <SaveStatus
        failed={saveFailed}
        status={status}
        invalid={Object.values(errors).some(Boolean)}
      />
      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={saving}>
          {saving ? "Saving..." : "Save answers"}
        </Button>
        <Link to="/plan" className={buttonClass("secondary")}>
          {status === "saved" ? "Go to your plan" : "Skip for now"}
        </Link>
      </div>
    </form>
  );
}

/** Phone: one question at a time. Next saves the question shown, if it has an answer. */
function OneAtATime({
  drafts,
  errors,
  setDraft,
  setErrors,
  save,
  saving,
  saveFailed,
}: LayoutProps) {
  const [step, setStep] = useState(0);
  const [finished, setFinished] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);
  const question = LEASE_QUESTIONS[step]!;
  const last = step === LEASE_QUESTIONS.length - 1;

  // After Next or Back, focus goes to the new question's heading, so a screen reader
  // starts reading from there. Not on first load, where focus stays where the page put it.
  useEffect(() => {
    if (moved.current) heading.current?.focus();
  }, [step, finished]);

  async function next(e: FormEvent) {
    e.preventDefault();
    const result = toAnswer(question, drafts[question.key]);
    if (result.kind === "invalid") {
      setErrors({ [question.key]: result.message });
      return;
    }
    if (result.kind === "answer" && !(await save([result.answer]))) return;
    moved.current = true;
    if (last) setFinished(true);
    else setStep(step + 1);
  }

  if (finished) {
    return (
      <div className="space-y-4">
        <h2 ref={heading} tabIndex={-1} className="text-lg font-semibold">
          All done
        </h2>
        <Banner tone="success">Your answers are saved. Your plan will update to match.</Banner>
        <Link to="/plan" className={buttonClass()}>
          Go to your plan
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={(e) => void next(e)} noValidate className="space-y-4">
      <h2 ref={heading} tabIndex={-1} className="text-sm font-medium text-ink-muted">
        Question {step + 1} of {LEASE_QUESTIONS.length}
      </h2>
      <fieldset disabled={saving}>
        <QuestionField
          question={question}
          draft={drafts[question.key]}
          error={errors[question.key]}
          onChange={(draft) => setDraft(question.key, draft)}
        />
      </fieldset>
      <SaveStatus failed={saveFailed} status="idle" invalid={false} />
      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={saving}>
          {saving ? "Saving..." : last ? "Finish" : "Next"}
        </Button>
        {step > 0 && (
          <Button
            variant="secondary"
            disabled={saving}
            onClick={() => {
              moved.current = true;
              setStep(step - 1);
            }}
          >
            Back
          </Button>
        )}
        <Link to="/plan" className={buttonClass("quiet")}>
          Skip for now
        </Link>
      </div>
    </form>
  );
}

function SaveStatus({
  failed,
  status,
  invalid,
}: {
  failed: boolean;
  status: "idle" | "saved" | "nothing";
  invalid: boolean;
}) {
  return (
    <div aria-live="polite">
      {failed ? (
        <Banner tone="danger">
          We couldn't save your answers. Check your connection and try again.
        </Banner>
      ) : invalid ? (
        <Banner tone="warning">Some answers need fixing. They're marked above.</Banner>
      ) : status === "saved" ? (
        <Banner tone="success">Saved. Your plan will update to match your lease.</Banner>
      ) : status === "nothing" ? (
        <Banner tone="info">Answer at least one question, or skip for now.</Banner>
      ) : null}
    </div>
  );
}
