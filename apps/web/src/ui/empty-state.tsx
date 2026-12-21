import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { IconTile } from "./icon-tile";
import type { Tone } from "./tone";

export interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  /** The colour of the icon's tile. Defaults to sky. */
  tone?: Tone;
  children?: ReactNode;
  action?: ReactNode;
}

/** What a screen shows when there's nothing yet, with the next step to take. */
export function EmptyState({ icon, title, tone = "sky", children, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-card border border-dashed border-line-strong p-8 text-center">
      <IconTile icon={icon} tone={tone} size="lg" />
      <h2 className="text-lg font-semibold">{title}</h2>
      {children && <div className="max-w-sm text-sm text-ink-muted">{children}</div>}
      {action}
    </div>
  );
}
