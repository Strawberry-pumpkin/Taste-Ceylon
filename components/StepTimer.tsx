"use client";

import { useEffect, useState } from "react";
import { ClockIcon } from "@/components/layout/icons";
import { useMessages } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n/format";

type TimerState =
  | { kind: "idle" }
  | { kind: "running"; endAt: number }
  | { kind: "paused"; leftMs: number }
  | { kind: "done" };

/** 125000 -> "2:05" */
function formatClock(ms: number) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

/**
 * Step timer: "Start N min timer" -> live countdown with Pause/Resume and Reset -> "Time's up".
 * Counts against an end time, so it stays right when the tab is throttled in the background.
 */
export function StepTimer({ minutes, stepNumber }: { minutes: number; stepNumber: number }) {
  const t = useMessages().recipe;
  const [state, setState] = useState<TimerState>({ kind: "idle" });
  const [now, setNow] = useState(0);

  useEffect(() => {
    if (state.kind !== "running") return;
    const id = window.setInterval(() => {
      const t = Date.now();
      if (t >= state.endAt) {
        setState({ kind: "done" });
        navigator.vibrate?.([200, 100, 200]);
      } else {
        setNow(t);
      }
    }, 250);
    return () => window.clearInterval(id);
  }, [state]);

  const start = (ms: number) => {
    const t = Date.now();
    setNow(t);
    setState({ kind: "running", endAt: t + ms });
  };

  const pill =
    "inline-flex h-10 items-center gap-2 rounded-r1 bg-chip px-3.5 text-base font-semibold text-ink tabular-nums transition-colors hover:bg-line";
  const link = "inline-flex h-10 items-center px-2 text-sm font-semibold text-leaf hover:underline";

  return (
    <div className="mt-3 flex flex-wrap items-center gap-2">
      {state.kind === "idle" ? (
        <button type="button" className={pill} onClick={() => start(minutes * 60_000)}>
          <ClockIcon className="size-5" />
          {fill(t.startTimer, { minutes })}
        </button>
      ) : state.kind === "done" ? (
        <>
          <span className="inline-flex h-10 items-center gap-2 rounded-r1 bg-leaf-done px-3.5 text-base font-semibold text-on-dark">
            <ClockIcon className="size-5" />
            {t.timesUp}
          </span>
          <button type="button" className={link} onClick={() => setState({ kind: "idle" })}>
            {t.reset}
          </button>
        </>
      ) : (
        <>
          <button
            type="button"
            className={pill}
            onClick={() =>
              state.kind === "running"
                ? setState({ kind: "paused", leftMs: state.endAt - Date.now() })
                : start(state.leftMs)
            }
          >
            <ClockIcon className="size-5" />
            <span className="sr-only">{fill(t.stepTimer, { number: stepNumber })} </span>
            {formatClock(state.kind === "running" ? state.endAt - now : state.leftMs)}
            <span className="text-mute">· {state.kind === "running" ? t.pause : t.resume}</span>
          </button>
          <button type="button" className={link} onClick={() => setState({ kind: "idle" })}>
            {t.reset}
          </button>
        </>
      )}
      <span aria-live="assertive" className="sr-only">
        {state.kind === "done" ? fill(t.timerFinished, { number: stepNumber }) : ""}
      </span>
    </div>
  );
}
