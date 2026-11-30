"use client";

import { useSyncExternalStore } from "react";
import { formatSessionTime } from "@/lib/format";

const noop = () => () => {};

/**
 * A class session time in the viewer's own time zone. The server (and the first paint)
 * shows Sri Lanka time, which is deterministic and safe to prerender; the browser then
 * switches to local time.
 */
export function SessionTime({ iso }: { iso: string }) {
  const label = useSyncExternalStore(
    noop,
    () => formatSessionTime(iso),
    () => formatSessionTime(iso, "Asia/Colombo"),
  );
  return <time dateTime={iso}>{label}</time>;
}
