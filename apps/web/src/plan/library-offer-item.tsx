import type { LibraryOffer } from "@clean-exit/shared";
import { CircleCheck } from "lucide-react";
import { useId, useState, type FormEvent } from "react";
import { Button, focusRing, TextField } from "../ui";

export interface LibraryOfferItemProps {
  offer: LibraryOffer;
  today: string;
  saving: boolean;
  failed: boolean;
  onAdd: (dueDate: string) => void;
}

/** One Library Task the Renter can add, with its suggested date ready to change. */
export function LibraryOfferItem({ offer, today, saving, failed, onAdd }: LibraryOfferItemProps) {
  const [dueDate, setDueDate] = useState(offer.suggestedDate);
  const [error, setError] = useState<string | null>(null);
  const titleId = useId();

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!dueDate || dueDate < today) {
      setError("Pick today or a later date.");
      return;
    }
    onAdd(dueDate);
  }

  return (
    <li
      aria-labelledby={titleId}
      className="space-y-2 border-t border-line pt-4 first:border-t-0 first:pt-0"
    >
      <h4 id={titleId} className="font-medium">
        {offer.title}
      </h4>
      <p className="text-sm text-ink-muted">{offer.why}</p>
      {offer.howTo && (
        <details className="text-sm">
          <summary
            className={`w-fit cursor-pointer rounded-control font-medium text-accent ${focusRing}`}
          >
            How to
          </summary>
          <p className="mt-1 text-ink">{offer.howTo}</p>
        </details>
      )}
      {offer.inPlan ? (
        <p className="flex items-center gap-2 text-sm font-medium text-success">
          <CircleCheck aria-hidden="true" className="size-4" />
          In your plan
        </p>
      ) : (
        <form onSubmit={submit} noValidate className="flex flex-wrap items-end gap-3">
          <div className="min-w-40 flex-1 @md:flex-none">
            <TextField
              label="Due date"
              aria-label={`Due date for ${offer.title}`}
              type="date"
              min={today}
              value={dueDate}
              disabled={saving}
              {...(error ? { error } : {})}
              onChange={(e) => {
                setDueDate(e.target.value);
                setError(null);
              }}
            />
          </div>
          <Button
            type="submit"
            variant="secondary"
            disabled={saving}
            aria-label={`Add ${offer.title}`}
          >
            {saving ? "Adding..." : "Add"}
          </Button>
        </form>
      )}
      {failed && (
        <p role="alert" className="text-sm text-danger">
          We couldn't add this task. Try again.
        </p>
      )}
    </li>
  );
}
