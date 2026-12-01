"use client";

import { CheckIcon } from "@/components/layout/icons";

type IngredientRowProps = {
  amount: string;
  item: string;
  checked: boolean;
  onToggle: () => void;
};

/** Tick row: 22 px checkbox (r-tag), amount column, item. Done = leaf-done fill + struck text. */
export function IngredientRow({ amount, item, checked, onToggle }: IngredientRowProps) {
  return (
    <label className="grid min-h-14 cursor-pointer grid-cols-[auto_var(--amount-col)_minmax(0,1fr)] items-center gap-x-3 px-4 py-3 desk:gap-x-4 desk:px-5">
      <span className="relative grid size-(--check) place-items-center">
        <input
          type="checkbox"
          checked={checked}
          onChange={onToggle}
          className="peer size-(--check) cursor-pointer appearance-none rounded-tag border-[1.5px] border-line bg-card transition-colors checked:border-leaf-done checked:bg-leaf-done"
        />
        <CheckIcon className="pointer-events-none absolute size-4 text-on-dark opacity-0 peer-checked:opacity-100" />
      </span>
      <span
        className={`text-base font-semibold tabular-nums ${checked ? "text-mute line-through" : "text-ink"}`}
      >
        {amount}
      </span>
      <span className={`text-base break-words ${checked ? "text-mute line-through" : "text-ink"}`}>
        {item}
      </span>
    </label>
  );
}
