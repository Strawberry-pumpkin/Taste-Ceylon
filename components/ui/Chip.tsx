"use client";

import type { ComponentPropsWithoutRef, ReactNode } from "react";

type ChipProps = Omit<ComponentPropsWithoutRef<"button">, "type"> & {
  selected?: boolean;
  icon?: ReactNode;
};

/** 38 px outlined pill; selected = ink fill, white text. Toggle semantics via aria-pressed. */
export function Chip({ selected = false, icon, children, className = "", ...props }: ChipProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={`inline-flex h-(--chip-h) shrink-0 snap-start items-center gap-1.5 rounded-full border px-4 text-sm font-semibold whitespace-nowrap transition-colors duration-150 ease-standard ${
        selected
          ? "border-ink bg-ink text-on-dark"
          : "border-line bg-card text-ink hover:border-mute"
      } ${className}`}
      {...props}
    >
      {icon}
      {children}
    </button>
  );
}
