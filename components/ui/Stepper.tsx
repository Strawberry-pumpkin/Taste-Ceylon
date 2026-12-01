"use client";

import { MinusIcon, PlusIcon } from "@/components/layout/icons";

type StepperProps = {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  /** What is being counted, for screen readers: "servings", "guests". */
  label: string;
};

/** − value + in a bordered white box (r1). 44 px buttons; value announced on change. */
export function Stepper({ value, onChange, min = 1, max = 99, label }: StepperProps) {
  const btn =
    "grid size-11 place-items-center rounded-r1 text-ink transition-colors hover:bg-chip disabled:text-line disabled:hover:bg-transparent";
  return (
    <div role="group" aria-label={label} className="inline-flex items-center rounded-r1 border border-line bg-card">
      <button
        type="button"
        className={btn}
        onClick={() => onChange(Math.max(min, value - 1))}
        disabled={value <= min}
        aria-label={`Fewer ${label}`}
      >
        <MinusIcon className="size-5" />
      </button>
      <output aria-live="polite" className="min-w-8 text-center text-base font-bold tabular-nums">
        {value}
      </output>
      <button
        type="button"
        className={btn}
        onClick={() => onChange(Math.min(max, value + 1))}
        disabled={value >= max}
        aria-label={`More ${label}`}
      >
        <PlusIcon className="size-5" />
      </button>
    </div>
  );
}
