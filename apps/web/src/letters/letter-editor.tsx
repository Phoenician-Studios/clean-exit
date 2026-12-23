import {
  fillLetter,
  unfilledPrompts,
  type LetterDetails,
  type LetterTemplate,
} from "@clean-exit/shared";
import { useState, type FormEvent } from "react";
import { useRenterToday } from "../plan/use-renter-today";
import { Banner, Button, buttonClass, Card, TextArea, TextField } from "../ui";
import { formatDate } from "../ui/format";
import { downloadFile } from "./download";
import { letterBodyProblem, letterValues, mailtoLink } from "./model";
import { letterPdf } from "./pdf";
import { useMarkSent } from "./use-mark-sent";

type Status = { tone: "success" | "danger"; text: string } | null;

/**
 * One letter, filled in and ready to edit. Copy, PDF and the mail link all use the text as
 * edited. Marking it as sent saves that text with the date, and checks off its Task.
 */
export function LetterEditor({
  moveId,
  template,
  details,
}: {
  moveId: string;
  template: LetterTemplate;
  details: LetterDetails;
}) {
  const today = useRenterToday(details.timeZone);
  const filled = fillLetter(template, letterValues(details, today));
  // Only the Renter's edits are kept; until they type, the letter follows the template.
  const [edited, setEdited] = useState<string | null>(null);
  const body = edited ?? filled.body;
  const prompts = unfilledPrompts(body);
  const bodyProblem = letterBodyProblem(body);

  const [status, setStatus] = useState<Status>(null);
  const [makingPdf, setMakingPdf] = useState(false);
  const [sentOn, setSentOn] = useState<string | null>(null);
  const [dateError, setDateError] = useState<string | null>(null);
  const sending = useMarkSent(moveId);
  const sentDate = sentOn ?? today;

  async function copy() {
    try {
      await navigator.clipboard.writeText(body);
      setStatus({ tone: "success", text: "Copied. Paste it wherever you're sending it." });
    } catch {
      setStatus({
        tone: "danger",
        text: "We couldn't copy it. Select the text and copy it yourself.",
      });
    }
  }

  async function savePdf() {
    if (makingPdf) return;
    setMakingPdf(true);
    try {
      downloadFile(
        await letterPdf(body, template.title),
        `${template.kind.replaceAll("_", "-")}.pdf`,
        "application/pdf",
      );
      setStatus({ tone: "success", text: "Your PDF is downloading." });
    } catch {
      setStatus({
        tone: "danger",
        text: "We couldn't make the PDF. Try again, or copy the text instead.",
      });
    } finally {
      setMakingPdf(false);
    }
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    if (bodyProblem) return;
    if (!sentDate || sentDate > today) {
      setDateError("Pick the day you sent it, today or earlier.");
      return;
    }
    void sending.markSent({
      kind: template.kind,
      templateVersion: template.version,
      body,
      sentOn: sentDate,
    });
  }

  return (
    <div className="grid gap-6 @3xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <div className="space-y-4">
        <Banner tone="info">
          This letter is a starting point, not legal advice. Check it against your lease before you
          send it.
        </Banner>
        {prompts.length > 0 && (
          <Banner tone="warning">
            Fill in the parts in brackets before you send it: {prompts.join(", ")}.
          </Banner>
        )}
        <TextArea
          label="Your letter"
          rows={20}
          value={body}
          {...(bodyProblem ? { error: bodyProblem } : {})}
          className="[&_textarea]:font-mono [&_textarea]:text-sm"
          onChange={(e) => {
            setEdited(e.target.value);
            sending.clearSaved();
          }}
        />
        {edited !== null && (
          <Button variant="quiet" onClick={() => setEdited(null)}>
            Start over from the template
          </Button>
        )}
      </div>

      <div className="space-y-6">
        <Card title="Send it">
          <div className="flex flex-col items-stretch gap-3">
            <Button variant="secondary" onClick={() => void copy()}>
              Copy the text
            </Button>
            <Button variant="secondary" disabled={makingPdf} onClick={() => void savePdf()}>
              {makingPdf ? "Making the PDF..." : "Download a PDF"}
            </Button>
            <a href={mailtoLink(filled.subject, body)} className={buttonClass("secondary")}>
              Open in my mail app
            </a>
          </div>
          <div aria-live="polite" className="mt-3">
            {status && <Banner tone={status.tone}>{status.text}</Banner>}
          </div>
        </Card>

        <Card title="Mark it as sent">
          <form onSubmit={submit} noValidate className="space-y-4">
            <fieldset disabled={sending.saving} className="space-y-4">
              <TextField
                label="Sent on"
                type="date"
                max={today}
                value={sentDate}
                {...(dateError ? { error: dateError } : {})}
                onChange={(e) => {
                  setSentOn(e.target.value);
                  setDateError(null);
                }}
              />
              {bodyProblem && (
                <p className="text-sm text-danger">
                  Your letter needs a change before you can mark it as sent.
                </p>
              )}
              <Button type="submit">{sending.saving ? "Saving..." : "Mark as sent"}</Button>
            </fieldset>
          </form>
          <div aria-live="polite" className="mt-3">
            {sending.saved && (
              <Banner tone="success">
                Saved as sent on {formatDate(sending.saved.letter.sentOn)}.
                {sending.saved.completedTaskId ? " Its task in your plan is checked off." : ""}
              </Banner>
            )}
            {sending.failed && (
              <Banner tone="danger">
                We couldn't save that. Check your connection and try again.
              </Banner>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
