import { Clock, FileText } from "lucide-react";
import { useId, useState } from "react";
import { Banner, Button, Card, EmptyState, focusRing, TextField } from "../ui";
import { DEPOSIT_RETURN_DAYS, DEPOSIT_TODAY, SAMPLE_DEPOSIT } from "./fixtures";
import {
  depositStatus,
  formatDate,
  formatMoney,
  parseDollars,
  plural,
  type DepositStatus,
} from "./model";
import { Screen } from "./screen";
import { ErrorState, LoadingState, OfflineBanner, type SketchState } from "./states";

type Outcome = "waiting" | "full" | "partial";

const OUTCOMES: { value: Outcome; label: string }[] = [
  { value: "waiting", label: "Nothing yet" },
  { value: "full", label: "All of it" },
  { value: "partial", label: "Part of it, or none" },
];

/** Deposit: the amount, the return deadline, what came back and the demand letter. */
export function DepositSketch({ state }: { state: SketchState }) {
  if (state === "empty") {
    return (
      <Screen title="Your deposit">
        <EmptyState icon={Clock} title="The deposit clock starts when you hand back the keys">
          Once you've moved out, mark the keys returned and we'll count down the{" "}
          {DEPOSIT_RETURN_DAYS} days your landlord has to return your deposit.
        </EmptyState>
      </Screen>
    );
  }
  if (state === "loading" || state === "error") {
    return (
      <Screen title="Your deposit">
        {state === "loading" ? (
          <LoadingState what="your deposit" />
        ) : (
          <ErrorState>
            We couldn't load your deposit. Check your connection and try again.
          </ErrorState>
        )}
      </Screen>
    );
  }
  return <ReadyDeposit offline={state === "offline"} />;
}

function ReadyDeposit({ offline }: { offline: boolean }) {
  const [outcome, setOutcome] = useState<Outcome>("waiting");
  const [received, setReceived] = useState("850");
  const id = useId();

  const typedCents = parseDollars(received);
  // Until the amount reads as dollars, the status stays as it was before the answer.
  const receivedCents =
    outcome === "full" ? SAMPLE_DEPOSIT.amountCents : outcome === "partial" ? typedCents : null;
  const status = depositStatus({ ...SAMPLE_DEPOSIT, receivedCents }, DEPOSIT_TODAY);

  return (
    <Screen
      title="Your deposit"
      intro={`You handed back the keys on ${formatDate(SAMPLE_DEPOSIT.moveOut ?? DEPOSIT_TODAY)}.`}
    >
      {offline && (
        <OfflineBanner>
          You can still record what came back. It syncs when you're back.
        </OfflineBanner>
      )}
      <div className="grid gap-6 @3xl:grid-cols-2">
        <Card title="Deposit">
          <p className="text-3xl font-semibold">
            {SAMPLE_DEPOSIT.amountCents === null
              ? "Amount not stated"
              : formatMoney(SAMPLE_DEPOSIT.amountCents)}
          </p>
          <div aria-live="polite" className="mt-3">
            <StatusLine status={status} />
          </div>
        </Card>

        <Card title="What came back?">
          <fieldset>
            <legend className="sr-only">What came back?</legend>
            {OUTCOMES.map((o) => (
              <label key={o.value} className="flex min-h-11 items-center gap-3">
                <input
                  type="radio"
                  name={`${id}-outcome`}
                  value={o.value}
                  checked={outcome === o.value}
                  onChange={() => setOutcome(o.value)}
                  className={`size-5 accent-accent ${focusRing}`}
                />
                {o.label}
              </label>
            ))}
          </fieldset>
          {outcome === "partial" && (
            <TextField
              className="mt-3"
              label="Amount you got back, in dollars"
              inputMode="decimal"
              value={received}
              onChange={(e) => setReceived(e.target.value)}
              {...(typedCents === null ? { error: "Enter an amount, for example 850." } : {})}
            />
          )}
        </Card>
      </div>

      {(status.kind === "partial" || status.kind === "late") && (
        <Card title="Ask for the rest">
          <div className="flex items-start gap-3">
            <FileText aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-accent" />
            <p className="text-sm">
              We'll write a letter asking your landlord for what they owe, with your move-out photos
              and the date you gave your forwarding address. You review it before it goes.
            </p>
          </div>
          <Button className="mt-4">Write my demand letter</Button>
        </Card>
      )}
    </Screen>
  );
}

function StatusLine({ status }: { status: DepositStatus }) {
  switch (status.kind) {
    case "not_moved_out":
      return <p>The clock starts when you hand back the keys.</p>;
    case "waiting":
      return (
        <p>
          <span className="font-semibold">{plural(status.daysLeft, "day")} left.</span> Your
          landlord has until {formatDate(status.deadline)} to return it or list what they kept.
        </p>
      );
    case "late":
      return (
        <Banner tone="warning">
          The deadline was {formatDate(status.deadline)}, {plural(status.daysLate, "day")} ago.
        </Banner>
      );
    case "received_full":
      return <Banner tone="success">You got your full deposit back.</Banner>;
    case "partial":
      return (
        <Banner tone="warning">
          {status.withheldCents === null
            ? "Your landlord kept part of your deposit."
            : `Your landlord kept ${formatMoney(status.withheldCents)}.`}
        </Banner>
      );
  }
}
