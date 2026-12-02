import type { SavedRecipes } from "../saved-recipes";

// Saved recipes kept on this device: used when Supabase is not configured, and for people
// who are not signed in (moved to their account when they sign in).

const KEY = "rasa:saved-recipes";
const listeners = new Set<() => void>();

function readAll(): string[] {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(parsed) ? parsed.filter((s): s is string => typeof s === "string") : [];
  } catch {
    return [];
  }
}

function writeAll(slugs: string[]) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(slugs));
  } catch {
    // Storage full or blocked (private mode): the hook keeps the change for this visit.
  }
  listeners.forEach((l) => l());
}

export const mockSavedRecipes: SavedRecipes = {
  async list() {
    return readAll();
  },

  async add(slug: string) {
    const current = readAll();
    if (!current.includes(slug)) writeAll([...current, slug]);
  },

  async remove(slug: string) {
    writeAll(readAll().filter((s) => s !== slug));
  },

  subscribe(onChange: () => void) {
    listeners.add(onChange);
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY) onChange(); // changed in another tab
    };
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(onChange);
      window.removeEventListener("storage", onStorage);
    };
  },
};

/** Empties the on-device list once it has been copied to the person's account. */
export function clearDeviceSavedRecipes() {
  writeAll([]);
}
