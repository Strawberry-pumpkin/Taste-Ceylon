/**
 * English: 35 -> "35 min", 90 -> "1 h 30", 120 -> "2 h". Other interface languages use the
 * browser's own short duration format ("1 h 30 min", "1時間30分").
 */
export function formatDuration(minutes: number, lang = "en") {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (lang === "en") {
    if (h === 0) return `${m} min`;
    return m === 0 ? `${h} h` : `${h} h ${m}`;
  }
  const parts = { ...(h ? { hours: h } : {}), ...(m || !h ? { minutes: m } : {}) };
  if ("DurationFormat" in Intl) {
    // @ts-expect-error Intl.DurationFormat is not in TypeScript's lib yet.
    return new Intl.DurationFormat(lang, { style: "short" }).format(parts) as string;
  }
  const unit = (value: number, name: "hour" | "minute") =>
    new Intl.NumberFormat(lang, { style: "unit", unit: name, unitDisplay: "short" }).format(value);
  return [h ? unit(h, "hour") : "", m || !h ? unit(m, "minute") : ""].filter(Boolean).join(" ");
}

/** Time into a class: 755 -> "12:35", 3725 -> "1:02:05". */
export function formatClock(totalSeconds: number) {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = String(totalSeconds % 60).padStart(2, "0");
  return h === 0 ? `${m}:${s}` : `${h}:${String(m).padStart(2, "0")}:${s}`;
}

/** Avatar letters: "Nirmala Perera" -> "NP". */
export function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const letters =
    parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : (parts[0] ?? "").slice(0, 2);
  return letters.toUpperCase();
}

/** Whole US dollars, no cents: 28 -> "$28" (CLAUDE.md > Content and language). */
export function formatPrice(usd: number) {
  return `$${Math.round(usd)}`;
}

/** US dollars, cents only when needed: 28 -> "$28", 23.8 -> "$23.80", 1.4 -> "$1.40". */
export function formatMoney(usd: number) {
  const cents = Math.round(usd * 100);
  return cents % 100 === 0 ? `$${cents / 100}` : `$${(cents / 100).toFixed(2)}`;
}

/**
 * Short session label in the interface language, e.g. "Thu 6 PM" or "Sat 10:30 AM", in
 * `timeZone` (omit for the viewer's own zone).
 */
export function formatSessionTime(iso: string, lang: string, timeZone?: string) {
  const date = new Date(iso);
  const weekday = new Intl.DateTimeFormat(lang, { weekday: "short", timeZone }).format(date);
  const hasMinutes =
    new Intl.DateTimeFormat("en", { minute: "numeric", timeZone }).format(date) !== "0";
  const time = new Intl.DateTimeFormat(lang, {
    hour: "numeric",
    minute: hasMinutes ? "2-digit" : undefined,
    timeZone,
  }).format(date);
  return `${weekday} ${time}`;
}

/**
 * How long ago, from `now` (ms), in the interface language: "Just now", "5 min ago",
 * "3 hours ago", "Yesterday", "2 days ago". Pass `now` in (don't read the clock during render).
 */
export function formatTimeAgo(iso: string, now: number, lang = "en") {
  const seconds = Math.max(0, (now - Date.parse(iso)) / 1000);
  const rtf = new Intl.RelativeTimeFormat(lang, { numeric: "auto" });
  const capitalise = (label: string) => label.charAt(0).toLocaleUpperCase(lang) + label.slice(1);
  if (seconds < 60) return lang === "en" ? "Just now" : capitalise(rtf.format(0, "second"));
  if (seconds < 3600) {
    const minutes = Math.floor(seconds / 60);
    if (lang === "en") return `${minutes} min ago`;
    return capitalise(
      new Intl.RelativeTimeFormat(lang, { style: "short" }).format(-minutes, "minute"),
    );
  }
  const label =
    seconds < 86_400
      ? rtf.format(-Math.floor(seconds / 3600), "hour")
      : rtf.format(-Math.floor(seconds / 86_400), "day");
  return capitalise(label);
}
