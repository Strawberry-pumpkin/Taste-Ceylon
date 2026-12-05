"use client";

import Image from "next/image";
import { useEffect, useRef, type ReactNode, type RefObject } from "react";
import { UsersIcon } from "@/components/layout/icons";
import { formatClock, initials } from "@/lib/format";
import { useLang, useMessages } from "@/lib/i18n/client";
import { fill, plural } from "@/lib/i18n/format";
import type { RoomConnection, RoomState, RoomStatus } from "@/lib/services/video-room";

type LiveStageProps = {
  state: RoomState;
  connection: RefObject<RoomConnection | null>;
  /**
   * Cook tile: who is speaking. `language` is the spoken language's name in the interface
   * language. `micOff` is for the cook's own screen.
   */
  speaker: { label: string; name: string; language: string; speaking: boolean; micOff?: boolean };
  /** Top-right button (learners: caption language). */
  action?: ReactNode;
  /** Learners: called from the "Tap to hear" button. */
  onEnableAudio?: () => void;
  captions: ReactNode;
};

const PILL = "inline-flex h-8 items-center gap-1.5 rounded-badge px-2.5 text-cap font-semibold";

export function LiveStage({
  state,
  connection,
  speaker,
  action,
  onEnableAudio,
  captions,
}: LiveStageProps) {
  const t = useMessages().live;
  const lang = useLang();
  const video = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (!state.hasVideo || !video.current) return;
    return connection.current?.attachVideo(video.current);
  }, [state.hasVideo, connection]);

  const live = state.status === "live";

  return (
    <section
      aria-label={t.video}
      className="relative aspect-(--live-video-ratio) w-full shrink-0 overflow-hidden desk:aspect-auto desk:min-h-0 desk:flex-1"
    >
      {/* Offline mock: a still photo stands in for the camera. */}
      {state.standInPhoto ? (
        <Image
          src="/live.jpg"
          alt={t.standInAlt}
          fill
          loading="eager"
          sizes="(min-width: 900px) 75vw, 160vw"
          className="object-cover"
        />
      ) : null}
      {state.hasVideo ? (
        <video
          ref={video}
          autoPlay
          playsInline
          muted
          className="absolute inset-0 size-full object-cover"
        />
      ) : null}
      {live && !state.hasVideo && !state.standInPhoto ? (
        <p className="absolute inset-0 grid place-items-center text-sm text-live-mute">{t.cameraOff}</p>
      ) : null}

      {/* Overlay controls clear the status bar. */}
      <div className="absolute inset-x-3 top-[calc(env(safe-area-inset-top)+var(--s2))] flex items-start justify-between gap-2 desk:top-3">
        {state.status === "live" ? (
          <ul className="flex gap-2">
            <li className={`${PILL} bg-alert`}>
              <span aria-hidden="true" className="size-1.5 rounded-full bg-on-dark" />
              {t.live}
            </li>
            <li className={`${PILL} glass-caption tabular-nums`}>
              <span className="sr-only">{t.timeInClass} </span>
              {formatClock(state.elapsedSeconds)}
            </li>
            <li className={`${PILL} glass-caption tabular-nums`}>
              <UsersIcon className="size-4" />
              <span aria-hidden="true">{state.viewers}</span>
              <span className="sr-only">{plural(lang, state.viewers, t.watching)}</span>
            </li>
          </ul>
        ) : (
          <p role="status" className={`${PILL} glass-caption`}>
            {t.status[state.status as Exclude<RoomStatus, "live">]}
          </p>
        )}

        <div className="flex min-w-0 flex-col items-end gap-3">
          {/* The cook's screen has no button; the tile keeps the same position. */}
          {action ?? <span aria-hidden="true" className="h-8" />}
          <div className="glass-caption flex max-w-(--live-tile-max) items-center gap-2.5 rounded-r1 py-2 pe-3 ps-2">
            <span
              aria-hidden="true"
              className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-avatar text-cap font-semibold text-ink"
            >
              {initials(speaker.name)}
            </span>
            <span className="min-w-0">
              <span className="block truncate text-cap font-semibold">{speaker.label}</span>
              <span className="block truncate text-cap text-live-mute">
                {speaker.micOff
                  ? t.micOff
                  : fill(speaker.speaking ? t.speaking : t.speaks, { language: speaker.language })}
              </span>
            </span>
            {speaker.speaking ? <VoiceBars /> : null}
          </div>
        </div>
      </div>

      {/* Browsers keep a page silent until the person taps it. */}
      {live && state.needsAudioTap && onEnableAudio ? (
        <div className="absolute inset-0 grid place-items-center p-6">
          <button
            type="button"
            onClick={onEnableAudio}
            className="h-13 rounded-btn bg-on-dark px-6 text-base font-semibold text-ink"
          >
            {t.tapToHear}
          </button>
        </div>
      ) : null}

      <div className="absolute inset-x-3 bottom-3 mx-auto max-w-(--live-caption-max) desk:bottom-6">
        {state.notice ? (
          <p role="status" className="glass-caption mb-2 rounded-r1 px-3.5 py-2 text-sm">
            {t.notices[state.notice]}
          </p>
        ) : null}
        {captions}
      </div>
    </section>
  );
}

/** Decorative "someone is talking" bars. */
function VoiceBars() {
  const heights = ["h-2", "h-4", "h-3", "h-4", "h-2"];
  return (
    <span aria-hidden="true" className="flex h-4 shrink-0 items-center gap-0.5">
      {heights.map((height, i) => (
        <span
          key={i}
          className={`w-0.5 animate-voice rounded-full bg-live-voice ${height}`}
          style={{ animationDelay: `${i * -170}ms` }}
        />
      ))}
    </span>
  );
}
