import { CaptionText } from "@/components/CaptionBar";
import type { CaptionLine } from "./hooks";

// TODO(i18n): strings go through the i18n layer once it exists.

type TranscriptPanelProps = {
  lines: readonly CaptionLine[];
  /** English name of the spoken language. */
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
  return (
    <>
      {lines.length === 0 ? (
        <p className="rounded-r1 bg-live-surface p-3.5 text-sm text-live-mute">
          Waiting for the cook to speak.
        </p>
      ) : (
        // Newest first, so the latest line is in view without scrolling.
        <ol aria-label="Transcript, newest first" className="flex flex-col gap-2">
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
        className="mt-1 inline-flex min-h-11 items-center rounded-tag text-left text-cap text-live-mute hover:text-on-dark"
      >
        {showOriginal ? "Hide" : "Show"} original {spoken} on video
      </button>
      <p className="text-cap text-live-mute">Captions are made by AI and can be wrong.</p>
    </>
  );
}
