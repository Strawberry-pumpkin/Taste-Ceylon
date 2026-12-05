"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { scanHistory } from "@/lib/services/client";
import type { ScanRecord } from "@/lib/services/scan-history";

/** How long "Undo" is offered after removing a scan, before the scan and photo are deleted. */
export const UNDO_MS = 8000;

type PendingRemoval = { record: ScanRecord; timer: ReturnType<typeof setTimeout> };

/**
 * The person's scans, newest first. `records` is null until the first load finishes.
 * `loadedAt` is when the list was read, for "2 days ago" labels without calling Date.now() in render.
 *
 * `remove(id)` hides the scan at once and deletes it after UNDO_MS unless `undoRemove()` is
 * called. One removal waits at a time: removing another, or leaving the page, deletes the
 * waiting one straight away.
 */
export function useScanHistory(enabled = true) {
  const [state, setState] = useState<{ records: ScanRecord[] | null; loadedAt: number }>({
    records: null,
    loadedAt: 0,
  });
  const [pending, setPending] = useState<ScanRecord | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const pendingRef = useRef<PendingRemoval | null>(null);

  useEffect(() => {
    // Signed out: scans aren't shown, so don't read them at all.
    if (!enabled) return;
    let active = true;
    const load = () =>
      scanHistory
        .list()
        .then((records) => {
          if (active) setState({ records, loadedAt: Date.now() });
        })
        .catch(() => {
          if (active) setState({ records: [], loadedAt: Date.now() });
        });
    void load();
    const unsubscribe = scanHistory.subscribe(() => void load());
    return () => {
      active = false;
      unsubscribe();
    };
  }, [enabled]);

  /** Deletes the waiting scan now (its undo time ran out, or something replaced it). */
  const commit = useCallback(() => {
    const current = pendingRef.current;
    if (!current) return;
    clearTimeout(current.timer);
    pendingRef.current = null;
    const { record } = current;
    // Drop it from the list now, so it doesn't flash back before the service reloads.
    setState((s) => ({ ...s, records: s.records?.filter((r) => r.id !== record.id) ?? null }));
    setPending(null);
    scanHistory.remove(record.id).catch((error: unknown) => {
      console.error("[scanHistory] could not remove scan", error);
      // Put it back where it was and say why it came back.
      setState((s) => ({
        ...s,
        records: s.records
          ? [...s.records, record].sort((a, b) => Date.parse(b.scannedAt) - Date.parse(a.scannedAt))
          : s.records,
      }));
      setFailed(`Couldn't remove ${record.result.name}. Try again.`);
    });
  }, []);

  // Leaving the page still deletes what the person removed.
  useEffect(() => commit, [commit]);

  const remove = useCallback(
    (id: string) => {
      const record = state.records?.find((r) => r.id === id);
      if (!record) return;
      commit(); // only one undo at a time
      setFailed(null);
      pendingRef.current = { record, timer: setTimeout(commit, UNDO_MS) };
      setPending(record);
    },
    [state.records, commit],
  );

  const undoRemove = useCallback(() => {
    const current = pendingRef.current;
    if (!current) return;
    clearTimeout(current.timer);
    pendingRef.current = null;
    setPending(null);
  }, []);

  const records = pending
    ? (state.records?.filter((r) => r.id !== pending.id) ?? null)
    : state.records;

  return {
    records,
    loadedAt: state.loadedAt,
    remove,
    /** The scan waiting to be deleted (show "Undo"), or null. */
    pendingRemoval: pending,
    undoRemove,
    /** Set when a delete failed (the scan is back in the list). */
    removeError: failed,
    clearRemoveError: () => setFailed(null),
  };
}
