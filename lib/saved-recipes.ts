"use client";

import { useCallback, useSyncExternalStore } from "react";
import { savedRecipes } from "@/lib/services/client";

// One shared in-memory copy of the saved slugs for every heart on screen, loaded from the
// SavedRecipes service (Supabase when signed in, this device otherwise). Taps update the
// screen at once; the save happens in the background and is undone on screen if it fails.

const EMPTY: readonly string[] = [];
const listeners = new Set<() => void>();
let slugs: readonly string[] = EMPTY;
/** Bumped by every load and tap, so an older load can't overwrite a newer tap. */
let version = 0;
let stopService: (() => void) | null = null;

function emit() {
  listeners.forEach((l) => l());
}

async function load() {
  const mine = ++version;
  try {
    const list = await savedRecipes.list();
    if (mine === version) {
      slugs = list;
      emit();
    }
  } catch (error) {
    console.error("[savedRecipes] could not load saved recipes", error);
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) {
    stopService = savedRecipes.subscribe(() => void load());
    void load();
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      stopService?.();
      stopService = null;
    }
  };
}

const getSnapshot = () => slugs;
const getServerSnapshot = () => EMPTY;

/** Saved recipe slugs plus a toggle. Server render and first paint see none saved. */
export function useSavedRecipes() {
  const saved = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const toggle = useCallback((slug: string) => {
    const wasSaved = slugs.includes(slug);
    version++;
    slugs = wasSaved ? slugs.filter((s) => s !== slug) : [...slugs, slug];
    emit();
    (wasSaved ? savedRecipes.remove(slug) : savedRecipes.add(slug)).catch((error: unknown) => {
      console.error("[savedRecipes] could not save the change", error);
      void load(); // put the heart back the way the account has it
    });
  }, []);

  return { saved, toggle };
}
