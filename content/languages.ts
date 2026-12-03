// Caption languages (CLAUDE.md > Content and language: "at least en, fr, de, es, it, ja,
// zh, ko, ta, hi, ru, ar"). Names are written in their own language and script.

export type Language = {
  code: string;
  name: string;
  /** English name, e.g. the second line in the caption language sheet. */
  english: string;
  /** Font utility for scripts Nunito does not cover. */
  font?: string;
  dir?: "rtl";
};

export const CAPTION_LANGUAGES: readonly Language[] = [
  { code: "en", name: "English", english: "English" },
  { code: "fr", name: "Français", english: "French" },
  { code: "de", name: "Deutsch", english: "German" },
  { code: "es", name: "Español", english: "Spanish" },
  { code: "it", name: "Italiano", english: "Italian" },
  { code: "ja", name: "日本語", english: "Japanese" },
  { code: "zh", name: "中文", english: "Chinese" },
  { code: "ko", name: "한국어", english: "Korean" },
  { code: "ta", name: "தமிழ்", english: "Tamil", font: "font-ta" },
  { code: "hi", name: "हिन्दी", english: "Hindi" },
  { code: "ru", name: "Русский", english: "Russian" },
  { code: "ar", name: "العربية", english: "Arabic", dir: "rtl" },
];

/** Languages a cook can teach in. TODO(product): confirm this list. */
export type SpokenLanguageCode = "si" | "ta" | "en";

const SINHALA: Language = { code: "si", name: "සිංහල", english: "Sinhala", font: "font-si" };

/** Any caption or spoken language; unknown codes fall back to English. */
export function getLanguage(code: string): Language {
  return [SINHALA, ...CAPTION_LANGUAGES].find((l) => l.code === code) ?? CAPTION_LANGUAGES[0];
}
