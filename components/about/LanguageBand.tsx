import { CAPTION_LANGUAGES } from "@/content/languages";
import { fill } from "@/lib/i18n/format";
import { getMessages } from "@/lib/i18n/server";

/** Gold chips are decoration only (a visual rhythm); they mean nothing different. */
const ACCENT_CODES = new Set(["en", "it", "ta"]);

/**
 * About: language-chip band. Leaf panel with the title on the left and every caption
 * language as a chip, each written in its own script. Stacked on phones.
 */
export async function LanguageBand() {
  const t = (await getMessages()).about.languages;
  return (
    <section aria-labelledby="languages-title" className="mx-auto w-full max-w-content px-gutter py-12 desk:py-20">
      <div data-reveal className="grid items-center gap-6 rounded-r3 bg-leaf p-6 desk:grid-cols-[9fr_11fr] desk:gap-10 desk:p-10">
        <div className="min-w-0">
          <h2 id="languages-title" className="text-h1 text-on-dark desk:text-h1-desk">
            {fill(t.title, { count: CAPTION_LANGUAGES.length })}
          </h2>
          <p className="mt-3 text-base text-on-dark-mute">
            {t.body}
          </p>
        </div>

        <ul className="flex min-w-0 flex-wrap gap-2 desk:gap-3">
          {CAPTION_LANGUAGES.map((lang) => (
            <li
              key={lang.code}
              lang={lang.code}
              dir={lang.dir}
              className={`inline-flex h-10 items-center rounded-full border px-4 text-base desk:px-5 ${lang.font ?? ""} ${
                ACCENT_CODES.has(lang.code)
                  ? "border-turmeric bg-turmeric text-ink"
                  : "border-(--glass-dark-line) bg-(--glass-dark-bg) text-on-dark"
              }`}
            >
              {lang.name}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
