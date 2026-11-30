// Caption languages (CLAUDE.md > Content and language: "at least en, fr, de, es, it, ja,
// zh, ko, ta, hi, ru, ar"). Names are written in their own language and script.

export type Language = {
  code: string;
  name: string;
  /** Font utility for scripts Nunito does not cover. */
  font?: string;
  dir?: "rtl";
};

export const CAPTION_LANGUAGES: readonly Language[] = [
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
