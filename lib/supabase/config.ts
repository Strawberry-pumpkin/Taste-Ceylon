export function getSupabaseConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!url || !anonKey) return null;
  return { url, anonKey };
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseConfig() !== null;
}

/** Allowed work-email domain for staff sign-in (matches PDF / CLAUDE.md). */
export const STAFF_EMAIL_DOMAIN = "@rasa.example";

export function isStaffEmail(email: string): boolean {
  return email.trim().toLowerCase().endsWith(STAFF_EMAIL_DOMAIN);
}

/** Validates safe internal redirect paths to prevent open redirects. */
export function safeNextPath(next: string | null | undefined, fallback = "/"): string {
  if (!next || !next.startsWith("/") || next.startsWith("//")) return fallback;
  return next;
}
