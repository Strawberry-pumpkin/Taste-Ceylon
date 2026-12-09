// Small helpers for dictionary strings. Safe on server and client.

/**
 * A language's name in the interface language: languageName("si", "fr") -> "cingalais".
 * Falls back to the code when the browser doesn't know it.
 */
export function languageName(code: string, inLang: string): string {
  try {
    return new Intl.DisplayNames(inLang, { type: "language" }).of(code) ?? code;
  } catch {
    return code;
  }
}

/** "{count} scans left" + { count: 3 } -> "3 scans left". Unknown names are left as they are. */
export function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in values ? String(values[name]) : match,
  );
}

/**
 * Plural forms, keyed by Intl.PluralRules category. `other` is required; languages use the
 * categories they need (Arabic: zero/one/two/few/many/other, Russian: one/few/many/other,
 * Japanese: other only).
 */
export type Plural = Partial<Record<Intl.LDMLPluralRule, string>> & { other: string };

/** Picks the form for `count` and fills `{count}` (plus any other values). */
export function plural(
  lang: string,
  count: number,
  forms: Plural,
  values: Record<string, string | number> = {},
): string {
  const category = new Intl.PluralRules(lang).select(count);
  return fill(forms[category] ?? forms.other, { count, ...values });
}
