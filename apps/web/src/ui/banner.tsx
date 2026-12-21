import { CircleAlert, CircleCheck, Info, TriangleAlert, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

export type BannerTone = "info" | "success" | "warning" | "danger";

const TONES: Record<BannerTone, { icon: LucideIcon; classes: string; label: string }> = {
  info: { icon: Info, classes: "bg-accent-soft text-ink", label: "Note" },
  success: { icon: CircleCheck, classes: "bg-success-soft text-success", label: "Done" },
  warning: { icon: TriangleAlert, classes: "bg-warning-soft text-warning", label: "Heads up" },
  danger: { icon: CircleAlert, classes: "bg-danger-soft text-danger", label: "Problem" },
};

export interface BannerProps {
  tone?: BannerTone;
  children: ReactNode;
  action?: ReactNode;
}

/**
 * A short message in the flow of the page. The tone is shown by an icon with a
 * hidden label as well as by colour, so it never relies on colour alone. Put it
 * inside an aria-live region when it appears in response to something.
 */
export function Banner({ tone = "info", children, action }: BannerProps) {
  const { icon: Icon, classes, label } = TONES[tone];
  return (
    <div className={`flex items-start gap-3 rounded-control p-3 text-sm ${classes}`}>
      <Icon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      <div className="flex-1">
        <span className="sr-only">{label}: </span>
        {children}
      </div>
      {action}
    </div>
  );
}
