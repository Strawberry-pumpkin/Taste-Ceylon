"use client";

import { useSyncExternalStore } from "react";

// Whether the cook's own words show above the translation. The caption language itself is the
// app-wide choice in lib/use-language.ts.

const ORIGINAL_KEY = "rasa:caption-original";
const listeners = new Set<() => void>();
/** Used when storage is blocked, so the choice still applies in this tab. */
let memory: string | null = null;

function read() {
  try {
    return window.localStorage.getItem(ORIGINAL_KEY) ?? memory;
  } catch {
    return memory;
  }
}

function write(value: string) {
  memory = value;
  try {
    window.localStorage.setItem(ORIGINAL_KEY, value);
  } catch {
    // Storage full or blocked: the in-memory value is used.
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

export function useShowOriginal(): [boolean, (show: boolean) => void] {
  const show = useSyncExternalStore(
    subscribe,
    () => read() !== "hidden",
    () => true,
  );
  return [show, (next) => write(next ? "shown" : "hidden")];
}
