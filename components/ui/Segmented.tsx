"use client";

import { useRef, type KeyboardEvent, type ReactNode } from "react";

type SegmentedOption<T extends string> = { value: T; label: ReactNode };

type SegmentedProps<T extends string> = {
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  /** Names the tab list for screen readers. */
  label: string;
  /** Prefix for tab/panel ids: tab `${idPrefix}-tab-${value}`, panel `${idPrefix}-panel-${value}`. */
  idPrefix: string;
  /** "dark" = separate tabs for the Live screen. */
  tone?: keyof typeof TONES;
};

const TONES = {
  light: {
    list: "grid auto-cols-fr grid-flow-col gap-1 rounded-btn bg-chip p-1",
    tab: "rounded-badge px-2 text-base",
    selected: "bg-card text-ink shadow-card",
    idle: "text-mute hover:text-ink",
  },
  dark: {
    list: "flex min-w-0 gap-2",
    tab: "rounded-r1 px-3.5 text-sm",
    selected: "bg-on-dark text-ink",
    idle: "bg-live-surface text-on-dark",
  },
} as const;

/**
 * Segmented control acting as tabs. Light: chip-fill track (r-btn), white thumb (r-s).
 * Arrow keys, Home and End move between tabs (WAI-ARIA tabs pattern, automatic activation).
 */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
  idPrefix,
  tone = "light",
}: SegmentedProps<T>) {
  const style = TONES[tone];
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  function onKeyDown(e: KeyboardEvent, index: number) {
    const last = options.length - 1;
    // In right-to-left languages the tabs run the other way, so the arrows swap.
    const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
    const forward = rtl ? "ArrowLeft" : "ArrowRight";
    const backward = rtl ? "ArrowRight" : "ArrowLeft";
    const next =
      e.key === forward ? (index === last ? 0 : index + 1)
      : e.key === backward ? (index === 0 ? last : index - 1)
      : e.key === "Home" ? 0
      : e.key === "End" ? last
      : null;
    if (next === null) return;
    e.preventDefault();
    onChange(options[next].value);
    refs.current[next]?.focus();
  }

  return (
    <div role="tablist" aria-label={label} className={style.list}>
      {options.map((o, i) => {
        const selected = o.value === value;
        return (
          <button
            key={o.value}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="tab"
            id={`${idPrefix}-tab-${o.value}`}
            aria-selected={selected}
            aria-controls={`${idPrefix}-panel-${o.value}`}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(o.value)}
            onKeyDown={(e) => onKeyDown(e, i)}
            className={`inline-flex h-11 min-w-0 items-center justify-center gap-1.5 truncate font-semibold transition-colors duration-150 ease-standard ${style.tab} ${
              selected ? style.selected : style.idle
            }`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
