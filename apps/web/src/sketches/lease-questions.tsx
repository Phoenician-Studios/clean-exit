import { LEASE_QUESTIONS, type LeaseQuestionKey } from "@clean-exit/shared";
import { useId, useState } from "react";
import { Highlighted } from "../lease-finder/highlighted";
import { rankForQuestion } from "../lease-finder/rank";
import {
  Banner,
  Button,
  Card,
  Checkbox,
  focusRing,
  TextField,
  TONE_CLASSES,
  type Tone,
} from "../ui";
import { SAMPLE_LEASE_SENTENCES } from "./fixtures";
import { Screen } from "./screen";
import { ErrorState, LoadingState, OfflineBanner, type SketchState } from "./states";

type Question = (typeof LEASE_QUESTIONS)[number];

/** What the Renter entered for one question, as typed. */
interface Draft {
  value: string | string[];
  notStated: boolean;
}

const SAMPLE_DRAFTS: Partial<Record<LeaseQuestionKey, Draft>> = {
  lease_end: { value: "2027-06-30", notStated: false },
  notice_days: { value: "60", notStated: false },
  notice_method: { value: "letter", notStated: false },
  deposit: { value: "1200", notStated: false },
  walkthrough: { value: "", notStated: true },
};

function isAnswered(d: Draft | undefined): boolean {
  if (!d) return false;
  return d.notStated || (Array.isArray(d.value) ? d.value.length > 0 : d.value !== "");
}

/** Lease questions: the six questions, each with its hint, "not stated" and the Lease Finder. */
export function LeaseQuestionsSketch({ state }: { state: SketchState }) {
  const [drafts, setDrafts] = useState(state === "empty" ? {} : SAMPLE_DRAFTS);
  const answered = LEASE_QUESTIONS.filter((q) => isAnswered(drafts[q.key])).length;

  if (state === "loading" || state === "error") {
    return (
      <Screen title="Your lease">
        {state === "loading" ? (
          <LoadingState what="your lease answers" />
        ) : (
          <ErrorState>
            We couldn't load your answers. Check your connection and try again.
          </ErrorState>
        )}
      </Screen>
    );
  }

  return (
    <Screen
      title="Your lease"
      intro={
        <span aria-live="polite">
          {answered} of {LEASE_QUESTIONS.length} answered
        </span>
      }
    >
      {state === "offline" && (
        <OfflineBanner>
          Your answers are saved on this device and sync when you're back.
        </OfflineBanner>
      )}
      {state === "empty" && (
        <Banner>
          Answer what you can. If your lease doesn't say, tick "My lease doesn't say" and the plan
          uses a safe default. Your answers set the dates in your plan.
        </Banner>
      )}
      <ol className="space-y-4 @3xl:grid @3xl:grid-cols-2 @3xl:gap-4 @3xl:space-y-0">
        {LEASE_QUESTIONS.map((q, i) => (
          <li key={q.key}>
            <QuestionCard
              number={i + 1}
              tone={QUESTION_TONES[i % QUESTION_TONES.length] ?? "accent"}
              question={q}
              draft={
                drafts[q.key] ?? { value: q.answerType === "checklist" ? [] : "", notStated: false }
              }
              onChange={(d) => setDrafts((all) => ({ ...all, [q.key]: d }))}
              finderOpen={state === "ready" && i === 0}
            />
          </li>
        ))}
      </ol>
    </Screen>
  );
}

/** Each question's number sits on a colour, cycling through the spot colours. */
const QUESTION_TONES: readonly Tone[] = ["sky", "violet", "sun", "coral"];

function QuestionCard({
  number,
  tone,
  question: q,
  draft,
  onChange,
  finderOpen,
}: {
  number: number;
  tone: Tone;
  question: Question;
  draft: Draft;
  onChange: (d: Draft) => void;
  finderOpen: boolean;
}) {
  const id = useId();
  const [showFinder, setShowFinder] = useState(finderOpen);

  return (
    <Card className="h-full">
      <fieldset>
        <legend className="flex items-start gap-3 text-base font-semibold">
          {/* The list already numbers the questions for a screen reader. */}
          <span
            aria-hidden="true"
            className={`inline-flex size-7 shrink-0 items-center justify-center rounded-full text-sm ${TONE_CLASSES[tone].solid}`}
          >
            {number}
          </span>
          <span className="pt-0.5">{q.prompt}</span>
        </legend>
        <p className="mt-1 text-sm text-ink-muted">{q.hint}</p>
        <div className="mt-3">
          <AnswerInput question={q} draft={draft} onChange={onChange} />
        </div>
        <Checkbox
          className="mt-2"
          label="My lease doesn't say"
          checked={draft.notStated}
          onChange={(e) => onChange({ ...draft, notStated: e.target.checked })}
        />
      </fieldset>

      <Button
        variant="quiet"
        className="-ml-4"
        aria-expanded={showFinder}
        aria-controls={`${id}-finder`}
        onClick={() => setShowFinder(!showFinder)}
      >
        Find it in my lease
      </Button>
      {showFinder && <FinderMatches id={`${id}-finder`} questionKey={q.key} />}
    </Card>
  );
}

function AnswerInput({
  question: q,
  draft,
  onChange,
}: {
  question: Question;
  draft: Draft;
  onChange: (d: Draft) => void;
}) {
  const id = useId();
  const off = draft.notStated;
  const text = typeof draft.value === "string" ? draft.value : "";
  const list = Array.isArray(draft.value) ? draft.value : [];
  const radio = `size-5 accent-accent ${focusRing}`;

  switch (q.answerType) {
    case "date":
      return (
        <TextField
          label="Lease end date"
          type="date"
          disabled={off}
          value={text}
          onChange={(e) => onChange({ ...draft, value: e.target.value })}
        />
      );
    case "days":
      return (
        <TextField
          label="Days of notice"
          type="number"
          min={0}
          inputMode="numeric"
          disabled={off}
          value={text}
          onChange={(e) => onChange({ ...draft, value: e.target.value })}
        />
      );
    case "amount":
      return (
        <TextField
          label="Deposit, in dollars"
          inputMode="decimal"
          disabled={off}
          value={text}
          onChange={(e) => onChange({ ...draft, value: e.target.value })}
        />
      );
    case "choice":
    case "yes_no": {
      const options =
        q.answerType === "choice"
          ? q.options
          : [
              { value: "yes", label: "Yes" },
              { value: "no", label: "No" },
            ];
      return (
        <div>
          {options.map((o) => (
            <label key={o.value} className="flex min-h-11 items-center gap-3">
              <input
                type="radio"
                name={`${id}-answer`}
                value={o.value}
                disabled={off}
                checked={text === o.value}
                onChange={() => onChange({ ...draft, value: o.value })}
                className={radio}
              />
              {o.label}
            </label>
          ))}
        </div>
      );
    }
    case "checklist":
      return (
        <div>
          {q.options.map((o) => (
            <Checkbox
              key={o.value}
              label={o.label}
              disabled={off}
              checked={list.includes(o.value)}
              onChange={(e) =>
                onChange({
                  ...draft,
                  value: e.target.checked ? [...list, o.value] : list.filter((v) => v !== o.value),
                })
              }
            />
          ))}
        </div>
      );
  }
}

/** The Lease Finder's top three sentences for one question, from the sample lease. */
function FinderMatches({ id, questionKey }: { id: string; questionKey: LeaseQuestionKey }) {
  const matches = rankForQuestion(SAMPLE_LEASE_SENTENCES, questionKey);
  return (
    <div id={id} className="mt-2 rounded-control bg-surface-muted p-3 text-sm">
      <p className="mb-2 text-ink-muted">From your lease, read on this device:</p>
      {matches.length === 0 ? (
        <p>Nothing found. Check the section the hint names.</p>
      ) : (
        <ol className="space-y-2">
          {matches.map((m) => (
            <li key={m.sentence.index}>
              <span className="block text-xs text-ink-muted">Page {m.sentence.page}</span>
              <Highlighted text={m.sentence.text} ranges={m.highlights} />
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
