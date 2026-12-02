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
            <CaptionText caption={secondary} className="line-clamp-2 text-cap text-live-mute" />
          ) : null}
          <CaptionText
            caption={main}
            className="line-clamp-3 text-caption font-semibold desk:text-caption-desk"
          />
        </div>
      ) : null}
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
