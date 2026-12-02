import type { ComponentPropsWithoutRef } from "react";

const VARIANTS = {
  primary: "bg-leaf text-on-dark active:bg-leaf-deep",
  outline: "border border-line text-ink hover:bg-chip",
  /** Ending or removing something, after a confirm step. */
  danger: "bg-alert text-on-dark",
} as const;

type ButtonProps = ComponentPropsWithoutRef<"button"> & { variant?: keyof typeof VARIANTS };

/** 52 px button. */
export function Button({ variant = "primary", className = "", ...props }: ButtonProps) {
  return (
    <button
      type="button"
      className={`inline-flex h-13 min-w-0 items-center justify-center gap-2 rounded-btn px-5 text-base font-semibold transition-colors duration-150 disabled:opacity-60 ${VARIANTS[variant]} ${className}`}
      {...props}
    />
  );
}
