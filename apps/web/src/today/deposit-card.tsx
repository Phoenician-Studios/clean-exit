import type { DepositSummary } from "@clean-exit/shared";
import { CircleAlert, PiggyBank } from "lucide-react";
import { Card } from "../ui";
import { depositStatus } from "./model";

/** Where the Deposit stands after move-out, or a note that it isn't tracked yet. */
export function DepositCard({ deposit, today }: { deposit: DepositSummary | null; today: string }) {
  if (!deposit) {
    return (
      <Card title="Deposit" icon={PiggyBank} tone="sun">
        <p className="text-sm">
          Once you've handed back the keys, this is where you'll see when your landlord has to
          return your Deposit.
        </p>
      </Card>
    );
  }

  const status = depositStatus(deposit, today);
  return (
    <Card title="Deposit" icon={PiggyBank} tone="sun">
      <p
        className={`flex items-center gap-2 text-2xl font-semibold ${status.tone === "late" ? "text-danger" : ""}`}
      >
        {status.tone === "late" && <CircleAlert aria-hidden="true" className="size-6 shrink-0" />}
        {status.headline}
      </p>
      <p className="mt-1 text-sm text-ink-muted">{status.detail}</p>
    </Card>
  );
}
