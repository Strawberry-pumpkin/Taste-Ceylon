"use client";

import { useSyncExternalStore } from "react";
import { CAPTION_LANGUAGES, type Language } from "@/content/languages";
import { useLang } from "@/lib/i18n/client";

// The caption language: what live classes are translated into. A separate setting from the
// interface language (lib/i18n), which the header picker changes. Until someone picks a caption
// language, captions follow the interface language.

export const LANGUAGES = CAPTION_LANGUAGES;

const STORAGE_KEY = "rasa.caption-lang";
/** Before the split, the one shared language was saved here; still honoured as a caption choice. */
const LEGACY_KEY = "rasa.lang";
const listeners = new Set<() => void>();

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  window.addEventListener("storage", onChange);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onChange);
  };
}

function readSaved(): string | null {
  const saved =
    window.localStorage.getItem(STORAGE_KEY) ?? window.localStorage.getItem(LEGACY_KEY);
  return saved && LANGUAGES.some((l) => l.code === saved) ? saved : null;
}

function writeCode(code: string) {
  window.localStorage.setItem(STORAGE_KEY, code);
  listeners.forEach((l) => l());
}

/** The saved caption language (or the interface language) and a setter. */
export function useCaptionLanguage(): [Language, (code: string) => void] {
  const uiLang = useLang();
  const saved = useSyncExternalStore(subscribe, readSaved, () => null);
  const code = saved ?? uiLang;
  const current = LANGUAGES.find((l) => l.code === code) ?? LANGUAGES[0];
  return [current, writeCode];
}
