"use client";

import { useEffect, useRef } from "react";
import { getLanguage } from "@/content/languages";
import type { Caption } from "@/lib/services/live-translation";

type CaptionBarProps = {
  /** What the cook said; omit to hide it. */
  original?: Caption;
  translation?: Caption;
};

/**
 * Captions over the video: the original line (small, muted) above the translation (large).
 * With no translation (same language), the original takes the large line.
 * Each box auto-scrolls to its bottom so the most recent words stay in view.
 */
export function CaptionBar({ original, translation }: CaptionBarProps) {
  const main = translation ?? original;
  const secondary = translation ? original : undefined;

  return (
    // The live region stays mounted so screen readers hear each new line.
    <div aria-live="polite" aria-atomic="true">
      {main ? (
        <div className="glass-caption rounded-r1 px-3.5 py-3 text-on-dark">
          {secondary ? (
            <ScrollingCaption
              caption={secondary}
              className="max-h-[2.85em] overflow-hidden text-cap text-live-mute"
            />
          ) : null}
          <ScrollingCaption
            caption={main}
            className="max-h-[4.2em] overflow-hidden text-caption font-semibold desk:text-caption-desk"
          />
        </div>
      ) : null}
    </div>
  );
}

function ScrollingCaption({ caption, className }: { caption: Caption; className: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [caption.text]);

  return (
    <div ref={ref} className={className}>
      <CaptionText caption={caption} className="" />
    </div>
  );
}

/** One caption line in its own language, font and direction. */
export function CaptionText({ caption, className }: { caption: Caption; className: string }) {
  const language = getLanguage(caption.lang);
  return (
    <p lang={caption.lang} dir={language.dir} className={`${language.font ?? ""} ${className}`}>
      {caption.text}
    </p>
  );
}
