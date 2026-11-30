/** 35 -> "35 min", 90 -> "1 h 30", 120 -> "2 h". */
export function formatDuration(minutes: number) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h} h` : `${h} h ${m}`;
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
 * Short session label, e.g. "Thu 6 PM" or "Sat 10:30 AM", in `timeZone`
 * (omit for the viewer's own zone). TODO(i18n): pass the UI locale.
 */
export function formatSessionTime(iso: string, timeZone?: string) {
  const date = new Date(iso);
  const weekday = new Intl.DateTimeFormat(undefined, { weekday: "short", timeZone }).format(date);
  const hasMinutes =
    new Intl.DateTimeFormat("en", { minute: "numeric", timeZone }).format(date) !== "0";
  const time = new Intl.DateTimeFormat(undefined, {
    hour: "numeric",
    minute: hasMinutes ? "2-digit" : undefined,
    timeZone,
  }).format(date);
  return `${weekday} ${time}`;
}
