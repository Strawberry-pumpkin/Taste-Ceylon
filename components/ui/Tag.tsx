import type { ReactNode } from "react";

const TONES = {
  chip: "bg-chip",
  /** Warm tint so "Contains egg" stands apart from plain ingredient tags. */
  allergen: "bg-allergen",
};

/** 26 px, radius tag, chip fill. For allergen and diet labels. */
export function Tag({
  children,
  tone = "chip",
}: {
  children: ReactNode;
  tone?: keyof typeof TONES;
}) {
  return (
    <span
      className={`inline-flex h-(--tag-h) items-center rounded-tag px-2.5 text-cap font-semibold text-ink ${TONES[tone]}`}
    >
      {children}
    </span>
  );
}
