#!/usr/bin/env node
// Generates messages/<lang>.json from messages/en.json with Gemini, then checks every file.
//
//   pnpm i18n:translate              translate keys that are new or whose English changed
//   pnpm i18n:translate --lang fr,ja only these languages
//   pnpm i18n:translate --all        retranslate everything
//   pnpm i18n:check                  check only (no API calls): missing keys, placeholders, tags
//
// Needs GEMINI_API_KEY (and optionally GEMINI_MODEL) in .env.local. Machine translations are a
// first draft: have a native speaker check the main screens of each language before launch.
//
// messages/.en-snapshot.json records the English each translation was made from, so a changed
// English string is retranslated everywhere on the next run.

import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const DIR = path.join(ROOT, "messages");
const SNAPSHOT = path.join(DIR, ".en-snapshot.json");

/** Same list as lib/i18n/config.ts (UI_LANGS), English first. */
const LANGS = ["fr", "de", "es", "it", "ja", "zh", "ko", "ta", "hi", "ru", "ar"];

const LANGUAGE_NOTES = {
  fr: "French (France). Use “vous”.",
  de: "German. Use “du” (friendly consumer app), sentence case for nouns as German grammar requires.",
  es: "Spanish (neutral, international). Use “tú”.",
  it: "Italian. Use “tu”.",
  ja: "Japanese. Polite です/ます style; no spaces between words.",
  // TODO(product): confirm Simplified Chinese (zh-Hans) is the intended script.
  zh: "Simplified Chinese (zh-Hans).",
  ko: "Korean. Polite 해요체 style.",
  ta: "Tamil (Sri Lankan usage where it differs). Natural, friendly register.",
  hi: "Hindi (Devanagari). Natural, friendly register; common English loanwords are fine.",
  ru: "Russian. Use “вы”.",
  ar: "Modern Standard Arabic. Friendly register.",
};

const RULES = `You translate the interface of Rasa, a web app that teaches Sri Lankan cooking
(recipes, a photo dish scanner, and paid live classes with Sri Lankan cooks).

Rules:
- Return JSON with exactly the same keys as the input. Translate values only.
- Keep every {placeholder} exactly as written, e.g. {count}, {name}. Never translate inside braces.
- Keep tags exactly: <b>…</b>, <plus>…</plus>, <count/>, <share/>, <date/>, <email/>. Translate the
  words between an opening and closing tag; move tags if the sentence order needs it.
- Keep these as they are: "Rasa", "Plus" (the paid plan's name), "Google", "Apple", "WhatsApp",
  "Supabase", email addresses, "$" prices, "LIVE" may be translated.
- Sri Lankan dish names (kottu, hoppers, string hoppers, kiribath, kavum, ambul thiyal, pol sambol,
  lamprais, odiyal kool, mallung, dhal, lunu miris, short eats) stay as they are, written in the
  target script when it isn't Latin. "Ayubowan" is a Sinhala greeting: keep it, transliterated.
- City names (Colombo, Kandy, Jaffna, Galle, Batticaloa): use the usual name in the target language.
- Short, plain, friendly UI copy. Sentence case where the script has case. No emoji.
- Values that are objects with keys like "one", "other", "few" are plural forms. Return an object
  with exactly the plural categories listed for the language, each a full sentence with {count}.
- "Learner" and "cook" are the two account types; "Chef studio" is the cooks' area of the app.`;

const args = process.argv.slice(2);
const checkOnly = args.includes("--check");
const all = args.includes("--all");
const langArg = args.find((a, i) => args[i - 1] === "--lang");
const langs = langArg ? langArg.split(",").map((l) => l.trim()) : LANGS;

const readJson = async (file, fallback) => {
  try {
    return JSON.parse(await readFile(file, "utf8"));
  } catch (error) {
    if (error.code === "ENOENT") return fallback;
    throw new Error(`${path.relative(ROOT, file)}: ${error.message}`);
  }
};

const isPlural = (value) =>
  value && typeof value === "object" && !Array.isArray(value) && typeof value.other === "string" &&
  Object.keys(value).every((k) => ["zero", "one", "two", "few", "many", "other"].includes(k));

/** { "a.b": "text" | ["x","y"] | {one,other} }: plural objects and arrays stay whole. */
function flatten(object, prefix = "", out = {}) {
  for (const [key, value] of Object.entries(object)) {
    const id = prefix ? `${prefix}.${key}` : key;
    if (typeof value === "string" || Array.isArray(value) || isPlural(value)) out[id] = value;
    else flatten(value, id, out);
  }
  return out;
}

/** Rebuilds the nested object in English's key order. */
function unflatten(english, flat, prefix = "") {
  const out = {};
  for (const [key, value] of Object.entries(english)) {
    const id = prefix ? `${prefix}.${key}` : key;
    if (typeof value === "string" || Array.isArray(value) || isPlural(value)) {
      if (flat[id] !== undefined) out[key] = flat[id];
    } else {
      out[key] = unflatten(value, flat, id);
    }
  }
  return out;
}

const tokens = (text) =>
  [...String(text).matchAll(/\{\w+\}|<\/?\w+\/?>/g)].map((m) => m[0]).sort().join(" ");

const pluralCategories = (lang) => new Intl.PluralRules(lang).resolvedOptions().pluralCategories;

/** Problems with one translated value, compared with its English source. */
function problems(lang, source, value) {
  if (value === undefined) return ["missing"];
  if (Array.isArray(source)) {
    if (!Array.isArray(value) || value.length !== source.length) return ["array length differs"];
    return source.flatMap((s, i) => problems(lang, s, value[i]));
  }
  if (isPlural(source)) {
    if (!value || typeof value !== "object") return ["plural forms missing"];
    const found = [];
    for (const category of pluralCategories(lang)) {
      if (typeof value[category] !== "string" || !value[category].trim()) {
        found.push(`plural "${category}" missing`);
      } else if (tokens(value[category]).replace("{count}", "") !== tokens(source.other).replace("{count}", "")) {
        // {count} may be dropped for "one"/"zero" in some languages; other tokens must match.
        found.push(`plural "${category}" placeholders/tags differ`);
      }
    }
    return found;
  }
  if (typeof value !== "string" || !value.trim()) return ["empty"];
  return tokens(value) === tokens(source) ? [] : [`placeholders/tags differ: ${tokens(value)}`];
}

async function callGemini(lang, batch) {
  const { GoogleGenAI } = await import("@google/genai");
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY is not set (run with --env-file=.env.local)");
  const ai = new GoogleGenAI({ apiKey });
  const prompt = `${RULES}

Target language: ${LANGUAGE_NOTES[lang]}
Plural categories for this language: ${pluralCategories(lang).join(", ")}

Input (JSON, keys are dotted paths):
${JSON.stringify(batch, null, 2)}`;
  const response = await ai.models.generateContent({
    model: process.env.GEMINI_MODEL || "gemini-3.8-flash",
    contents: prompt,
    config: { responseMimeType: "application/json", temperature: 0.2 },
  });
  return JSON.parse(response.text ?? "{}");
}

const english = await readJson(path.join(DIR, "en.json"));
const source = flatten(english);
const snapshot = flatten(await readJson(SNAPSHOT, {}));
let failed = false;

for (const lang of langs) {
  if (!LANGS.includes(lang)) throw new Error(`Unknown language "${lang}"`);
  const file = path.join(DIR, `${lang}.json`);
  const current = flatten(await readJson(file, {}));

  if (!checkOnly) {
    const todo = Object.keys(source).filter(
      (id) =>
        all ||
        problems(lang, source[id], current[id]).length > 0 ||
        JSON.stringify(snapshot[id]) !== JSON.stringify(source[id]),
    );
    // About 60 strings a request keeps answers well inside the model's output limit.
    for (let i = 0; i < todo.length; i += 60) {
      const ids = todo.slice(i, i + 60);
      const batch = Object.fromEntries(ids.map((id) => [id, source[id]]));
      process.stdout.write(`${lang}: translating ${i + ids.length}/${todo.length}\r`);
      let answer = {};
      for (let attempt = 1; attempt <= 3; attempt++) {
        try {
          answer = await callGemini(lang, batch);
          break;
        } catch (error) {
          if (attempt === 3) throw error;
          await new Promise((r) => setTimeout(r, 2000 * attempt));
        }
      }
      for (const id of ids) {
        if (problems(lang, source[id], answer[id]).length === 0) current[id] = answer[id];
      }
    }
    if (todo.length) process.stdout.write("\n");
    await writeFile(file, `${JSON.stringify(unflatten(english, current), null, 2)}\n`);
  }

  const report = Object.keys(source)
    .map((id) => [id, problems(lang, source[id], current[id])])
    .filter(([, p]) => p.length > 0);
  const stale = Object.keys(source).filter(
    (id) => JSON.stringify(snapshot[id]) !== JSON.stringify(source[id]),
  );
  if (report.length) {
    failed = true;
    console.log(`${lang}: ${report.length} problem(s), English is shown instead`);
    for (const [id, p] of report.slice(0, 10)) console.log(`  ${id}: ${p.join("; ")}`);
    if (report.length > 10) console.log(`  …and ${report.length - 10} more`);
  } else if (checkOnly && stale.length) {
    failed = true;
    console.log(`${lang}: ${stale.length} key(s) changed in English since the last translation`);
  } else {
    console.log(`${lang}: ok`);
  }
}

// Only a full, successful run moves the snapshot forward.
if (!checkOnly && !langArg && !failed) {
  await writeFile(SNAPSHOT, `${JSON.stringify(english, null, 2)}\n`);
}
process.exitCode = failed ? 1 : 0;
