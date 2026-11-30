"use client";

import { useCallback, useSyncExternalStore } from "react";

// Saved recipes, kept in localStorage for now so they work offline and without an account.
// TODO: move behind a `SavedRecipes` service in lib/services once accounts store user data.

const KEY = "rasa:saved-recipes";
const EMPTY: readonly string[] = [];
const listeners = new Set<() => void>();

let cachedRaw: string | null = null;
let cachedSlugs: readonly string[] = EMPTY;

function read(): readonly string[] {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(KEY);
  } catch {
    return cachedSlugs; // storage blocked (e.g. private mode): keep in-memory state
  }
  if (raw === cachedRaw) return cachedSlugs; // stable reference for useSyncExternalStore
  cachedRaw = raw;
  try {
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    cachedSlugs = Array.isArray(parsed) ? parsed.filter((s) => typeof s === "string") : EMPTY;
  } catch {
    cachedSlugs = EMPTY;
  }
  return cachedSlugs;
}

function write(slugs: readonly string[]) {
  cachedSlugs = slugs;
  cachedRaw = JSON.stringify(slugs);
  try {
    window.localStorage.setItem(KEY, cachedRaw);
  } catch {
    // Storage full or blocked: the in-memory value still updates this session.
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) listener(); // another tab changed it
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** Saved recipe slugs plus a toggle. Server render and first paint see none saved. */
export function useSavedRecipes() {
  const saved = useSyncExternalStore(subscribe, read, () => EMPTY);

  const toggle = useCallback((slug: string) => {
    const current = read();
    write(current.includes(slug) ? current.filter((s) => s !== slug) : [...current, slug]);
  }, []);

  return { saved, toggle };
}
