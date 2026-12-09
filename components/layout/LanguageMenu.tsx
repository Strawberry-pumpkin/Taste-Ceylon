"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { Language } from "@/content/languages";
import { useMessages, useUiLanguage } from "@/lib/i18n/client";
import { UI_LANGUAGES, isUiLang } from "@/lib/i18n/config";
import { fill } from "@/lib/i18n/format";
import { CheckIcon, GlobeIcon } from "./icons";

/** Desktop interface-language chip in the TopNav. Captions have their own setting (Live). */
export function LanguageMenu() {
  const t = useMessages().language;
  const [open, setOpen] = useState(false);
  const [current, setCode] = useUiLanguage();
  const code = current.code;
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

  function choose(next: Language) {
    setOpen(false);
    if (next.code === code || !isUiLang(next.code)) return;
    setCode(next.code); // reloads the page in the new language
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={fill(t.current, { name: current.name })}
        onClick={() => setOpen((o) => !o)}
        className="inline-flex h-11 items-center gap-2 whitespace-nowrap rounded-full border border-line bg-card px-4 text-base font-semibold text-ink transition-colors duration-150 hover:bg-chip"
      >
        <GlobeIcon className="size-5" />
        <span
          lang={current.code}
          dir={current.dir}
          className={`${current.font ?? ""} group-data-fit2/nav:hidden`}
        >
          {current.name}
        </span>
        {/* Short form when the nav is crowded (FitNav); the aria-label keeps the full name. */}
        <span aria-hidden="true" className="hidden uppercase group-data-fit2/nav:inline">
          {current.code}
        </span>
      </button>

      <div
        id={listId}
        hidden={!open}
        className="absolute end-0 top-full z-10 mt-2 max-h-[min(var(--menu-max-h),70dvh)] w-56 overflow-y-auto rounded-r2 border border-line bg-card p-1.5 shadow-nav"
      >
        <ul aria-label={t.choose}>
          {UI_LANGUAGES.map((lang) => {
            const selected = lang.code === code;
            return (
              <li key={lang.code}>
                <button
                  type="button"
                  aria-pressed={selected}
                  onClick={() => choose(lang)}
                  className={`flex h-11 w-full items-center justify-between gap-3 rounded-r1 px-3 text-start text-base transition-colors duration-150 hover:bg-chip ${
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
