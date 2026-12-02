import type { ComponentPropsWithoutRef } from "react";

const TONES = {
  /** Round control on the live screen: off. */
  off: "w-(--control) bg-live-control text-on-dark",
  /** Round control on the live screen: on. */
  on: "w-(--control) bg-on-dark text-ink",
  /** Wider red pill: leave or end the call. */
  danger: "w-(--control-wide) bg-alert text-on-dark",
} as const;

type IconButtonProps = Omit<ComponentPropsWithoutRef<"button">, "aria-label"> & {
  /** Spoken name; the button shows only an icon. */
  label: string;
  tone: keyof typeof TONES;
};

export function IconButton({ label, tone, className = "", ...props }: IconButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      className={`inline-flex h-(--control) shrink-0 items-center justify-center rounded-full transition-colors duration-150 disabled:opacity-60 ${TONES[tone]} ${className}`}
      {...props}
    />
  );
}
