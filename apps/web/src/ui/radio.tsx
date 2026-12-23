import type { InputHTMLAttributes, ReactNode } from "react";
import { focusRing } from "./focus";

export interface RadioProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type"> {
  label: ReactNode;
}

/** A native radio button with its label. The whole row is the touch target, at least 44 px tall. */
export function Radio({ label, className, ...props }: RadioProps) {
  return (
    <label className={`flex min-h-11 cursor-pointer items-center gap-3 ${className ?? ""}`}>
      <input type="radio" className={`size-5 shrink-0 accent-accent ${focusRing}`} {...props} />
      <span>{label}</span>
    </label>
  );
}
