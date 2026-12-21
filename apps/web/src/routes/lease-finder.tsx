import { LEASE_QUESTIONS, type LeaseQuestionKey } from "@clean-exit/shared";
import { useRef, useState, type ChangeEvent, type ReactNode } from "react";
import { extractPdfText } from "../lease-finder/extract";
import { findAnswers, type Highlight, type LeaseMatch } from "../lease-finder/rank";
import { splitIntoSentences, type LeaseSentence } from "../lease-finder/sentences";
import { Banner, Button, buttonClass, focusRing } from "../ui";

/** A match the Renter chose, by question, since one sentence can answer two questions. */
interface Selection {
  question: LeaseQuestionKey;
  sentence: LeaseSentence;
}

type State =
  | { kind: "idle" }
  | { kind: "reading"; fileName: string }
  | { kind: "no_text"; fileName: string }
  | { kind: "error"; fileName: string }
  | {
      kind: "done";
      fileName: string;
      sentences: LeaseSentence[];
      matches: Record<LeaseQuestionKey, LeaseMatch[]>;
    };

/**
 * The Lease Finder: points the Renter to the sentences in their lease that answer each
 * Lease Question. The PDF is read in the browser and never sent anywhere. Everything
 * is held in this component's state, so it's dropped when the Renter leaves.
 */
export function LeaseFinder() {
  const [state, setState] = useState<State>({ kind: "idle" });
  const [selected, setSelected] = useState<Selection | null>(null);
  // Each pick gets a number. Results from an older pick are dropped.
  const latestPick = useRef(0);

  async function onFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const pick = ++latestPick.current;
    const isLatest = () => pick === latestPick.current;
    setSelected(null);
    setState({ kind: "reading", fileName: file.name });
    try {
      const { getDocument } = await import("../lease-finder/pdfjs");
      const result = await extractPdfText(new Uint8Array(await file.arrayBuffer()), getDocument);
      if (!isLatest()) return;
      if (result.kind === "no_text") {
        setState({ kind: "no_text", fileName: file.name });
        return;
      }
      const sentences = splitIntoSentences(result.pages);
      setState({ kind: "done", fileName: file.name, sentences, matches: findAnswers(sentences) });
    } catch {
      if (isLatest()) setState({ kind: "error", fileName: file.name });
    }
  }

  return (
    <main className="mx-auto max-w-5xl p-4 sm:p-6">
      <h1 className="text-2xl font-semibold sm:text-3xl">Find it in my lease</h1>
      <p className="mt-2 max-w-2xl text-ink-muted">
        Choose your lease PDF and we'll point to the sentences that answer each question. Your lease
        stays on this device. It's never uploaded.
      </p>

      <label
        className={`mt-4 cursor-pointer ${buttonClass("primary")} focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-focus`}
      >
        Choose a PDF
        <input type="file" accept="application/pdf" className="sr-only" onChange={onFile} />
      </label>
      {state.kind === "done" && (
        <Button
          variant="quiet"
          className="ml-3"
          onClick={() => {
            latestPick.current++;
            setState({ kind: "idle" });
            setSelected(null);
          }}
        >
          Clear
        </Button>
      )}

      <div aria-live="polite" className="mt-4">
        {state.kind === "reading" && <p>Reading {state.fileName}...</p>}
        {state.kind === "no_text" && (
          <Banner tone="warning">
            We couldn't find any text in {state.fileName}. It looks like a scan or a photo. Answer
            the questions from your paper copy instead. Each question says where to look.
          </Banner>
        )}
        {state.kind === "error" && (
          <Banner tone="danger">
            We couldn't open {state.fileName}. Check that it's a PDF, or answer the questions from
            your paper copy.
          </Banner>
        )}
      </div>

      {state.kind === "done" && (
        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_22rem]">
          <ol className="space-y-6">
            {LEASE_QUESTIONS.map((q) => (
              <li key={q.key}>
                <h2 className="font-medium">{q.prompt}</h2>
                {state.matches[q.key].length === 0 ? (
                  <p className="mt-1 text-sm text-ink-muted">Nothing found. {q.hint}</p>
                ) : (
                  <ul className="mt-2 space-y-2">
                    {state.matches[q.key].map((m) => {
                      const isSelected =
                        selected?.question === q.key &&
                        selected.sentence.index === m.sentence.index;
                      return (
                        <li key={m.sentence.index}>
                          <button
                            type="button"
                            aria-pressed={isSelected}
                            onClick={() => setSelected({ question: q.key, sentence: m.sentence })}
                            className={`w-full rounded-control border border-line bg-surface p-3 text-left text-sm hover:border-line-strong aria-pressed:border-accent aria-pressed:bg-accent-soft ${focusRing}`}
                          >
                            <span className="mb-1 block text-xs text-ink-muted">
                              Page {m.sentence.page}
                            </span>
                            <Highlighted text={m.sentence.text} ranges={m.highlights} />
                          </button>
                          {isSelected && (
                            <div className="mt-2 lg:hidden">
                              <Context sentences={state.sentences} selected={m.sentence} />
                            </div>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </li>
            ))}
          </ol>
          <aside className="hidden lg:block">
            <div className="sticky top-6">
              {selected ? (
                <Context sentences={state.sentences} selected={selected.sentence} />
              ) : (
                <p className="text-sm text-ink-muted">
                  Choose a match to see it in context in your lease.
                </p>
              )}
            </div>
          </aside>
        </div>
      )}
    </main>
  );
}

function Highlighted({ text, ranges }: { text: string; ranges: Highlight[] }) {
  const parts: ReactNode[] = [];
  let at = 0;
  for (const r of ranges) {
    parts.push(text.slice(at, r.start));
    parts.push(
      <mark key={r.start} className="rounded bg-highlight px-0.5 text-ink">
        {text.slice(r.start, r.end)}
      </mark>,
    );
    at = r.end;
  }
  parts.push(text.slice(at));
  return <span>{parts}</span>;
}

/** The chosen sentence with the two before and after it on the same page. */
function Context({ sentences, selected }: { sentences: LeaseSentence[]; selected: LeaseSentence }) {
  const around = sentences.filter(
    (s) => s.page === selected.page && Math.abs(s.index - selected.index) <= 2,
  );
  return (
    <section className="rounded-card bg-surface-muted p-4 text-sm leading-relaxed">
      <h3 className="mb-2 text-xs font-medium text-ink-muted">
        In your lease, page {selected.page}
      </h3>
      <p>
        {around.map((s) => (
          <span
            key={s.index}
            className={s.index === selected.index ? "bg-highlight font-medium" : ""}
          >
            {s.text}{" "}
          </span>
        ))}
      </p>
    </section>
  );
}
