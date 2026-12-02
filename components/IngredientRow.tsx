"use client";

import { CheckIcon } from "@/components/layout/icons";

type IngredientRowProps = {
  amount: string;
  item: string;
  checked: boolean;
  onToggle: () => void;
  /** "dark" = a filled row for the Live screen. */
  tone?: keyof typeof TONES;
};

const TONES = {
  light: {
    row: "min-h-14 px-4 desk:gap-x-4 desk:px-5",
    box: "border-line bg-card",
    text: "text-ink",
    done: "text-mute",
  },
  dark: {
    row: "min-h-13 rounded-r1 bg-live-surface px-3.5",
    box: "border-live-line",
    text: "text-on-dark",
    done: "text-live-mute",
  },
} as const;

/** Tick row: 22 px checkbox (r-tag), amount column, item. Done = leaf-done fill + struck text. */
export function IngredientRow({
  amount,
  item,
  checked,
  onToggle,
  tone = "light",
}: IngredientRowProps) {
  const style = TONES[tone];
  const text = checked ? `${style.done} line-through` : style.text;

  return (
    <label
      className={`grid cursor-pointer grid-cols-[auto_var(--amount-col)_minmax(0,1fr)] items-center gap-x-3 py-3 ${style.row}`}
    >
      <span className="relative grid size-(--check) place-items-center">
        <input
          type="checkbox"
          checked={checked}
          onChange={onToggle}
          className={`peer size-(--check) cursor-pointer appearance-none rounded-tag border-[1.5px] transition-colors checked:border-leaf-done checked:bg-leaf-done ${style.box}`}
        />
        <CheckIcon className="pointer-events-none absolute size-4 text-on-dark opacity-0 peer-checked:opacity-100" />
      </span>
      <span className={`text-base font-semibold tabular-nums ${text}`}>{amount}</span>
      <span className={`text-base break-words ${text}`}>{item}</span>
    </label>
  );
}
