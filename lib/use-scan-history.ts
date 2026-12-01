"use client";

import { useEffect, useState } from "react";
import { scanHistory } from "@/lib/services/client";
import type { ScanRecord } from "@/lib/services/scan-history";

/**
 * The person's scans, newest first. `records` is null until the first load finishes.
 * `loadedAt` is when the list was read, for "2 days ago" labels without calling Date.now() in render.
 */
export function useScanHistory() {
  const [state, setState] = useState<{ records: ScanRecord[] | null; loadedAt: number }>({
    records: null,
    loadedAt: 0,
  });

  useEffect(() => {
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
  }, []);

  return { ...state, remove: (id: string) => scanHistory.remove(id) };
}
