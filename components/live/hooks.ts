"use client";

import { useEffect, useRef, useState } from "react";
import { liveTranslation, videoRoom } from "@/lib/services/client";
import type { Caption } from "@/lib/services/live-translation";
import type { InitialMedia, RoomConnection, RoomRole, RoomState } from "@/lib/services/video-room";

const CONNECTING: RoomState = {
  status: "connecting",
  viewers: 0,
  elapsedSeconds: 0,
  hasVideo: false,
  standInPhoto: false,
  speaking: false,
  microphoneOn: false,
  cameraOn: false,
  handRaised: false,
  needsAudioTap: false,
  notice: null,
  captionLanguages: [],
};

/** Joins the room while the screen is shown and `enabled` is true; leaves otherwise. */
export function useLiveRoom(
  classId: string,
  role: RoomRole,
  enabled = true,
  initialMedia?: InitialMedia,
) {
  const connection = useRef<RoomConnection | null>(null);
  const [state, setState] = useState(CONNECTING);
  const initialMic = initialMedia?.microphoneOn ?? true;
  const initialCam = initialMedia?.cameraOn ?? true;

  useEffect(() => {
    if (!enabled) return;
    const joined = videoRoom.join(classId, role, {
      microphoneOn: initialMic,
      cameraOn: initialCam,
    });
    connection.current = joined;
    const unsubscribe = joined.subscribe(setState);
    return () => {
      unsubscribe();
      joined.leave();
      connection.current = null;
    };
  }, [classId, role, enabled, initialMic, initialCam]);

  return { state: enabled ? state : CONNECTING, connection };
}

/** One spoken line: what was said and, if needed, its translation. */
export type CaptionLine = {
  id: string;
  tMs: number;
  original?: Caption;
  translation?: Caption;
};

const NO_LINES: readonly CaptionLine[] = [];

/** Caption lines in `lang`, oldest first. */
export function useCaptions(classId: string, lang: string) {
  const key = `${classId}:${lang}`;
  const [log, setLog] = useState({ key, lines: NO_LINES });

  useEffect(
    () =>
      liveTranslation.subscribe(classId, lang, (caption) => {
        setLog((previous) => {
          // Lines in the previous language are dropped when the language changes.
          const lines = previous.key === key ? previous.lines : NO_LINES;
          const existing = lines.find((l) => l.id === caption.id);
          const line = {
            ...(existing ?? { id: caption.id, tMs: caption.tMs }),
            [caption.track]: caption,
          };
          return {
            key,
            lines: [...lines.filter((l) => l.id !== caption.id), line].sort(
              (a, b) => a.tMs - b.tMs,
            ),
          };
        });
      }),
    [classId, lang, key],
  );

  return log.key === key ? log.lines : NO_LINES;
}
