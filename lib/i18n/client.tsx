"use client";

import { createContext, useContext, type ReactNode } from "react";
import { LANG_COOKIE, getUiLanguage, type UiLang } from "./config";
import type { Messages } from "./messages";

type I18n = { lang: UiLang; messages: Messages };

const I18nContext = createContext<I18n | null>(null);

/** Mounted once in the root layout with the page's language and dictionary. */
export function I18nProvider({ lang, messages, children }: I18n & { children: ReactNode }) {
  return <I18nContext.Provider value={{ lang, messages }}>{children}</I18nContext.Provider>;
}

function useI18n(): I18n {
  const value = useContext(I18nContext);
  if (!value) throw new Error("useMessages() needs <I18nProvider> (app/[lang]/layout.tsx)");
  return value;
}

/** The interface dictionary, in Client Components. Server Components use getMessages(). */
export function useMessages(): Messages {
  return useI18n().messages;
}

/** The interface language code, in Client Components. */
export function useLang(): UiLang {
  return useI18n().lang;
}

/**
 * The interface language and a setter. Changing it saves the cookie and reloads, so every page
 * (and the client router cache) comes back in the new language.
 */
export function useUiLanguage() {
  const lang = useLang();
  return [getUiLanguage(lang), setUiLanguage] as const;
}

export function setUiLanguage(code: UiLang) {
  // One year; SameSite=Lax so it is sent on normal navigations.
  document.cookie = `${LANG_COOKIE}=${code}; path=/; max-age=31536000; samesite=lax`;
  window.location.reload();
}
