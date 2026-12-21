import type { ButtonHTMLAttributes } from "react";
import { focusRing } from "./focus";

export type ButtonVariant = "primary" | "secondary" | "quiet" | "danger";

const VARIANTS: Record<ButtonVariant, string> = {
  primary: "bg-accent text-on-accent hover:opacity-90",
  secondary: "border border-line-strong bg-surface text-ink hover:bg-surface-muted",
  quiet: "text-accent underline-offset-4 hover:underline",
  danger: "bg-danger text-on-danger hover:opacity-90",
};

/**
 * The classes for a button. Exported so an element that has to be something
 * else, such as the label wrapping a file input, can still look like a button.
 */
export function buttonClass(variant: ButtonVariant = "primary"): string {
  return [
    "inline-flex min-h-11 items-center justify-center gap-2 rounded-control px-4 text-sm font-medium",
    "disabled:cursor-not-allowed disabled:opacity-50",
    focusRing,
    VARIANTS[variant],
  ].join(" ");
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
}

/** A real button, at least 44 px tall. Defaults to type="button" so it never submits a form by accident. */
export function Button({ variant = "primary", className, type = "button", ...props }: ButtonProps) {
  return (
    <button
      type={type}
      className={className ? `${buttonClass(variant)} ${className}` : buttonClass(variant)}
      {...props}
    />
  );
}
