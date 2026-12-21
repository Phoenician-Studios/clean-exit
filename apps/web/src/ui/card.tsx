import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { IconTile } from "./icon-tile";
import type { Tone } from "./tone";

export interface CardProps {
  title?: string;
  /** An icon shown on a tile of colour beside the title. */
  icon?: LucideIcon;
  /** The tile's colour. Defaults to the accent. */
  tone?: Tone;
  children: ReactNode;
  className?: string;
}

/**
 * A plain panel for grouping related content, with an optional heading. It's not
 * a landmark, so a screen with many cards doesn't fill the landmark list.
 */
export function Card({ title, icon, tone, children, className }: CardProps) {
  return (
    <div className={`rounded-card border border-line bg-surface p-4 sm:p-6 ${className ?? ""}`}>
      {title && (
        <div className="mb-3 flex items-center gap-3">
          {icon && <IconTile icon={icon} {...(tone ? { tone } : {})} />}
          <h2 className="text-lg font-semibold">{title}</h2>
        </div>
      )}
      {children}
    </div>
  );
}
