import en from "@/messages/en.json";
import type { UiLang } from "./config";

/**
 * Every interface string, keyed by screen. messages/en.json is the source; the other files are
 * generated from it by `node scripts/translate-messages.mjs` and may lag behind, so missing keys
 * fall back to English.
 */
export type Messages = typeof en;

const loaders: Record<Exclude<UiLang, "en">, () => Promise<{ default: unknown }>> = {
  fr: () => import("@/messages/fr.json"),
  de: () => import("@/messages/de.json"),
  es: () => import("@/messages/es.json"),
  it: () => import("@/messages/it.json"),
  ja: () => import("@/messages/ja.json"),
  zh: () => import("@/messages/zh.json"),
  ko: () => import("@/messages/ko.json"),
  ta: () => import("@/messages/ta.json"),
  hi: () => import("@/messages/hi.json"),
  ru: () => import("@/messages/ru.json"),
  ar: () => import("@/messages/ar.json"),
};

export async function loadMessages(lang: UiLang): Promise<Messages> {
  if (lang === "en") return en;
  const translated = (await loaders[lang]()).default;
  return withFallback(en, translated) as Messages;
}

/** Deep-merges a translation over English, keeping only keys (and value shapes) English has. */
function withFallback(base: unknown, over: unknown): unknown {
  if (typeof base === "string") return typeof over === "string" && over.trim() ? over : base;
  if (Array.isArray(base)) {
    return base.map((item, i) => withFallback(item, Array.isArray(over) ? over[i] : undefined));
  }
  if (base && typeof base === "object") {
    const source = over && typeof over === "object" ? (over as Record<string, unknown>) : {};
    return Object.fromEntries(
      Object.entries(base).map(([key, value]) => [key, withFallback(value, source[key])]),
    );
  }
  return base;
}
