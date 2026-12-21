import type { LucideIcon } from "lucide-react";
import { TONE_CLASSES, type Tone } from "./tone";

export interface IconTileProps {
  icon: LucideIcon;
  tone?: Tone;
  size?: "md" | "lg";
  className?: string;
}

const SIZES = {
  md: { tile: "size-10 rounded-control", icon: "size-5" },
  lg: { tile: "size-14 rounded-full", icon: "size-7" },
};

/** An icon on a solid tile of colour. Decorative: the text beside it says what it means. */
export function IconTile({ icon: Icon, tone = "accent", size = "md", className }: IconTileProps) {
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center ${SIZES[size].tile} ${TONE_CLASSES[tone].solid} ${className ?? ""}`}
    >
      <Icon className={SIZES[size].icon} />
    </span>
  );
}
