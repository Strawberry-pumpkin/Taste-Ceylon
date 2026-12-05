"use client";

import { CheckIcon } from "@/components/layout/icons";
import { StepTimer } from "@/components/StepTimer";
import { useMessages } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n/format";

type StepRowProps = {
  number: number;
  text: string;
  timerMinutes?: number;
  done: boolean;
  onToggle: () => void;
};

/** 32 px number circle (tap to mark done), step text, optional timer. Done = leaf-done fill. */
export function StepRow({ number, text, timerMinutes, done, onToggle }: StepRowProps) {
  const t = useMessages().recipe;
  return (
    <div className="flex gap-3 px-4 py-4 desk:gap-4 desk:px-5 desk:py-5">
      {/* 44 px hit area around the 32 px circle */}
      <button
        type="button"
        aria-pressed={done}
        aria-label={fill(done ? t.stepDone : t.step, { number })}
        onClick={onToggle}
        className="-m-1.5 grid size-11 shrink-0 place-items-center rounded-full"
      >
        <span
          className={`grid size-(--step-num) place-items-center rounded-full border text-base font-bold tabular-nums transition-colors ${
            done ? "border-leaf-done bg-leaf-done text-on-dark" : "border-line bg-card text-ink"
          }`}
        >
          {done ? <CheckIcon className="size-4" /> : number}
        </span>
      </button>
      <div className="min-w-0 flex-1 pt-1">
        <p className={`text-base ${done ? "text-mute line-through" : "text-ink"}`}>{text}</p>
        {timerMinutes ? <StepTimer minutes={timerMinutes} stepNumber={number} /> : null}
      </div>
    </div>
  );
}
