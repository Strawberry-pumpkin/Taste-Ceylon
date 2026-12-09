import { cookies } from "next/headers";
import { lang } from "next/root-params";
import { DEFAULT_LANG, LANG_COOKIE, isUiLang, type UiLang } from "./config";
import { loadMessages, type Messages } from "./messages";

/**
 * The interface language of the page being rendered, from the hidden `[lang]` root segment
 * (proxy.ts rewrites `/recipes` to `/fr/recipes` from the `rasa.lang` cookie). Server
 * Components only; it is known at build time, so pages stay static.
 */
export async function getLang(): Promise<UiLang> {
  const value = await lang();
  return isUiLang(value) ? value : DEFAULT_LANG;
}

/** The dictionary for the page being rendered. Server Components only. */
export async function getMessages(): Promise<Messages> {
  return loadMessages(await getLang());
}

/**
 * For Server Actions and Route Handlers, where root params are not available: reads the
 * language cookie directly.
 */
export async function getActionMessages(): Promise<Messages> {
  const value = (await cookies()).get(LANG_COOKIE)?.value;
  return loadMessages(isUiLang(value) ? value : DEFAULT_LANG);
}
