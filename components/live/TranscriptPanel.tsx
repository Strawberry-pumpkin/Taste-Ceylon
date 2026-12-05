"use client";

import { CaptionText } from "@/components/CaptionBar";
import { useMessages } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n/format";
import type { CaptionLine } from "./hooks";

type TranscriptPanelProps = {
  lines: readonly CaptionLine[];
  /** The spoken language, named in the interface language. */
  spoken: string;
  showOriginal: boolean;
  onShowOriginal: (show: boolean) => void;
};

export function TranscriptPanel({
  lines,
  spoken,
  showOriginal,
  onShowOriginal,
}: TranscriptPanelProps) {
  const t = useMessages().live.transcript;
  return (
    <>
      {lines.length === 0 ? (
        <p className="rounded-r1 bg-live-surface p-3.5 text-sm text-live-mute">
          {t.waiting}
        </p>
      ) : (
        // Newest first, so the latest line is in view without scrolling.
        <ol aria-label={t.label} className="flex flex-col gap-2">
          {lines.toReversed().map((line) => (
            <li key={line.id} className="rounded-r1 bg-live-surface p-3.5">
              {line.translation ? (
                <CaptionText caption={line.translation} className="text-base" />
              ) : null}
              {line.original ? (
                <CaptionText
                  caption={line.original}
                  className={line.translation ? "text-cap text-live-mute" : "text-base"}
                />
              ) : null}
            </li>
          ))}
        </ol>
      )}
      <button
        type="button"
        onClick={() => onShowOriginal(!showOriginal)}
        className="mt-1 inline-flex min-h-11 items-center rounded-tag text-start text-cap text-live-mute hover:text-on-dark"
      >
        {fill(showOriginal ? t.hideOriginal : t.showOriginal, { language: spoken })}
      </button>
      <p className="text-cap text-live-mute">{t.aiWarning}</p>
    </>
  );
}
