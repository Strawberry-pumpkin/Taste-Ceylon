"use client";

import { HeartIcon } from "@/components/layout/icons";

type SaveButtonProps = {
  recipeName: string;
  saved: boolean;
  onToggle: () => void;
};

// TODO(i18n): labels go through the i18n layer once it exists.

/**
 * 44 px round white button over a dish photo. Phones: always visible. Desk: shows on card
 * hover or keyboard focus, and always once saved (no hover-only interactions).
 */
export function SaveButton({ recipeName, saved, onToggle }: SaveButtonProps) {
  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={saved ? `Remove ${recipeName} from saved` : `Save ${recipeName}`}
      onClick={onToggle}
      className={`grid size-11 place-items-center rounded-full bg-card text-alert shadow-card transition-[opacity,transform] duration-200 ease-standard active:scale-90 ${
        saved
          ? ""
          : "desk:opacity-0 desk:group-focus-within:opacity-100 desk:group-hover:opacity-100"
      }`}
    >
      <HeartIcon className="size-5" fill={saved ? "currentColor" : "none"} />
    </button>
  );
}
