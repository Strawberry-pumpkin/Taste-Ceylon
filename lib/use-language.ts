"use client";

import { useSyncExternalStore } from "react";
import { CAPTION_LANGUAGES, type Language } from "@/content/languages";

// TODO(product): the UI-language list is not defined. This reuses the minimum caption
// languages from CLAUDE.md; confirm which languages the interface itself will ship in.
export const LANGUAGES = CAPTION_LANGUAGES;

// TODO(i18n): replace this localStorage store with the i18n layer's locale once it exists.
const STORAGE_KEY = "rasa.lang";
const DEFAULT_CODE = "en";
const listeners = new Set<() => void>();

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  window.addEventListener("storage", onChange);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onChange);
  };
}

function readCode() {
  const saved = window.localStorage.getItem(STORAGE_KEY);
  return saved && LANGUAGES.some((l) => l.code === saved) ? saved : DEFAULT_CODE;
}

function writeCode(code: string) {
  window.localStorage.setItem(STORAGE_KEY, code);
  listeners.forEach((l) => l());
}

/**
 * The one saved language, shared by the desktop LanguageMenu and the phone language sheet
 * (globe button and Menu > Caption language). Every caller stays in sync.
 */
export function useLanguage(): [Language, (code: string) => void] {
  const code = useSyncExternalStore(subscribe, readCode, () => DEFAULT_CODE);
  const current = LANGUAGES.find((l) => l.code === code) ?? LANGUAGES[0];
  return [current, writeCode];
}
