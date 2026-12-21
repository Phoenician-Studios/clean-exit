import type { ReactNode } from "react";
import type { Highlight } from "./rank";

/** A lease sentence with its matched keywords marked. */
export function Highlighted({ text, ranges }: { text: string; ranges: Highlight[] }) {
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
