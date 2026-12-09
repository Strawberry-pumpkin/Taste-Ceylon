// Interface languages. Safe to import anywhere (server, client, proxy).
// The interface ships in the same 12 languages as captions (CLAUDE.md > Content and language).
// The interface language and the caption language are separate settings: this one lives in the
// `rasa.lang` cookie so the server can render each page in it; the caption language lives in
// lib/use-language.ts and defaults to this one.

import { CAPTION_LANGUAGES, type Language } from "@/content/languages";

export const UI_LANGS = ["en", "fr", "de", "es", "it", "ja", "zh", "ko", "ta", "hi", "ru", "ar"] as const;
export type UiLang = (typeof UI_LANGS)[number];

export const DEFAULT_LANG: UiLang = "en";

/** Cookie holding the chosen interface language. Read by proxy.ts on every page request. */
export const LANG_COOKIE = "rasa.lang";

export const UI_LANGUAGES: readonly Language[] = UI_LANGS.map(
  (code) => CAPTION_LANGUAGES.find((l) => l.code === code)!,
);

export function isUiLang(value: unknown): value is UiLang {
  return typeof value === "string" && (UI_LANGS as readonly string[]).includes(value);
}

export function getUiLanguage(code: string): Language {
  return UI_LANGUAGES.find((l) => l.code === code) ?? UI_LANGUAGES[0];
}

export function langDir(code: string): "rtl" | "ltr" {
  return getUiLanguage(code).dir === "rtl" ? "rtl" : "ltr";
}

/** Best interface language for an Accept-Language header ("fr-CH, fr;q=0.9, en;q=0.8"). */
export function pickLang(acceptLanguage: string | null | undefined): UiLang {
  if (!acceptLanguage) return DEFAULT_LANG;
  const wanted = acceptLanguage
    .split(",")
    .map((part) => {
      const [tag, ...params] = part.trim().split(";");
      const q = params.find((p) => p.trim().startsWith("q="));
      return { base: tag.trim().toLowerCase().split("-")[0], q: q ? Number(q.split("=")[1]) : 1 };
    })
    .filter((entry) => entry.base && entry.q > 0)
    .sort((a, b) => b.q - a.q);
  return wanted.find((entry) => isUiLang(entry.base))?.base as UiLang | undefined ?? DEFAULT_LANG;
}
