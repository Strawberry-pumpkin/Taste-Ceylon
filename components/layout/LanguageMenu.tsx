"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { CheckIcon, GlobeIcon } from "./icons";

type Language = { code: string; name: string; font?: string; dir?: "rtl" };

// TODO(product): the UI-language list is not defined. This reuses the minimum caption
// languages from CLAUDE.md; confirm which languages the interface itself will ship in.
const LANGUAGES: readonly Language[] = [
  { code: "en", name: "English" },
  { code: "fr", name: "Français" },
  { code: "de", name: "Deutsch" },
  { code: "es", name: "Español" },
  { code: "it", name: "Italiano" },
  { code: "ja", name: "日本語" },
  { code: "zh", name: "中文" },
  { code: "ko", name: "한국어" },
  { code: "ta", name: "தமிழ்", font: "font-ta" },
  { code: "hi", name: "हिन्दी" },
  { code: "ru", name: "Русский" },
  { code: "ar", name: "العربية", dir: "rtl" },
];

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

export function LanguageMenu() {
  const [open, setOpen] = useState(false);
  const code = useSyncExternalStore(subscribe, readCode, () => DEFAULT_CODE);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const listId = useId();

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const current = LANGUAGES.find((l) => l.code === code) ?? LANGUAGES[0];

  function choose(next: Language) {
    writeCode(next.code);
    setOpen(false);
    buttonRef.current?.focus();
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={`Language: ${current.name}`}
        onClick={() => setOpen((o) => !o)}
        className="inline-flex h-11 items-center gap-2 whitespace-nowrap rounded-full border border-line bg-card px-4 text-base font-semibold text-ink transition-colors duration-150 hover:bg-chip"
      >
        <GlobeIcon className="size-5" />
        <span lang={current.code} dir={current.dir} className={current.font}>
          {current.name}
        </span>
      </button>

      <div
        id={listId}
        hidden={!open}
        className="absolute right-0 top-full z-10 mt-2 max-h-[min(var(--menu-max-h),70dvh)] w-56 overflow-y-auto rounded-r2 border border-line bg-card p-1.5 shadow-nav"
      >
        <ul aria-label="Choose language">
          {LANGUAGES.map((lang) => {
            const selected = lang.code === code;
            return (
              <li key={lang.code}>
                <button
                  type="button"
                  aria-pressed={selected}
                  onClick={() => choose(lang)}
                  className={`flex h-11 w-full items-center justify-between gap-3 rounded-r1 px-3 text-left text-base transition-colors duration-150 hover:bg-chip ${
                    selected ? "font-semibold text-ink" : "text-ink"
                  }`}
                >
                  <span lang={lang.code} dir={lang.dir} className={lang.font}>
                    {lang.name}
                  </span>
                  {selected ? <CheckIcon className="size-5 shrink-0 text-leaf" /> : null}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
