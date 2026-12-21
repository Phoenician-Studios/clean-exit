import type { ReactNode } from "react";

export interface CardProps {
  title?: string;
  children: ReactNode;
  className?: string;
}

/**
 * A plain panel for grouping related content, with an optional heading. It's not
 * a landmark, so a screen with many cards doesn't fill the landmark list.
 */
export function Card({ title, children, className }: CardProps) {
  return (
    <div className={`rounded-card border border-line bg-surface p-4 sm:p-6 ${className ?? ""}`}>
      {title && <h2 className="mb-3 text-lg font-semibold">{title}</h2>}
      {children}
    </div>
  );
}
