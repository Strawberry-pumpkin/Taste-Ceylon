"use client";

import { useSyncExternalStore } from "react";
import { useLang } from "@/lib/i18n/client";
import { formatSessionTime } from "@/lib/format";

const noop = () => () => {};

/**
 * A class session time in the viewer's own time zone, in the interface language. The server
 * (and the first paint) shows Sri Lanka time, which is deterministic and safe to prerender;
 * the browser then switches to local time.
 */
export function SessionTime({ iso }: { iso: string }) {
  const lang = useLang();
  const label = useSyncExternalStore(
    noop,
    () => formatSessionTime(iso, lang),
    () => formatSessionTime(iso, lang, "Asia/Colombo"),
  );
  return <time dateTime={iso}>{label}</time>;
}
