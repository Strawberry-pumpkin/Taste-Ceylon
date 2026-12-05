"use client";

import type { ReactNode } from "react";
import { useMessages } from "@/lib/i18n/client";

type LiveScreenProps = {
  /** Used by screen readers; the design shows no visible title. */
  title: string;
  stage: ReactNode;
  controls: ReactNode;
  panel: ReactNode;
};

/**
 * Dark live layout. Phones: video, controls, panel in one scrolling column.
 * Desktop: video and control bar on the left, 420 px panel on the right.
 */
export function LiveScreen({ title, stage, controls, panel }: LiveScreenProps) {
  const t = useMessages().live;
  return (
    // -mt/pt: the dark background runs behind the floating nav.
    // data-photo-hero: the video runs under the status bar (see "Status band" in globals.css).
    <main data-photo-hero className="flex min-h-dvh min-w-0 flex-1 flex-col bg-live-bg text-on-dark desk:-mt-24 desk:h-dvh desk:min-h-0 desk:flex-none desk:flex-row desk:pt-24">
      <h1 className="sr-only">{title}</h1>
      <div className="flex min-w-0 flex-col desk:min-h-0 desk:flex-1">
        {stage}
        <div
          role="group"
          aria-label={t.callControls}
          className="flex shrink-0 items-center justify-center gap-3 p-4 desk:h-(--live-bar-h) desk:bg-live-bar"
        >
          {controls}
        </div>
      </div>
      <div className="min-w-0 px-4 pb-[calc(env(safe-area-inset-bottom)+var(--s4))] desk:w-(--live-panel-w) desk:shrink-0 desk:overflow-y-auto desk:border-s desk:border-live-control desk:pt-4">
        {panel}
      </div>
    </main>
  );
}
