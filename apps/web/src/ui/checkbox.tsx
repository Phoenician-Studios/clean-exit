import type { InputHTMLAttributes, ReactNode } from "react";
import { focusRing } from "./focus";

export interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type"> {
  label: ReactNode;
}

/** A native checkbox with its label. The whole row is the touch target, at least 44 px tall. */
export function Checkbox({ label, className, ...props }: CheckboxProps) {
  return (
    <label className={`flex min-h-11 cursor-pointer items-center gap-3 ${className ?? ""}`}>
      <input type="checkbox" className={`size-5 shrink-0 accent-accent ${focusRing}`} {...props} />
      <span>{label}</span>
    </label>
  );
}
