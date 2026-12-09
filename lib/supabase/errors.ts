import type { Messages } from "@/lib/i18n/messages";

/**
 * Translates raw Supabase Auth / Postgres error messages into plain, user-friendly copy in the
 * interface language (`t` = messages.authErrors). Never expose raw vendor error strings in the
 * UI (PDF p.9).
 */
export function friendlyAuthError(
  raw: string | null | undefined,
  t: Messages["authErrors"],
): string {
  const msg = (raw ?? "").toLowerCase();
  if (!msg) return t.generic;

  if (msg.includes("invalid login credentials") || msg.includes("invalid_credentials")) {
    return t.credentials;
  }
  if (msg.includes("email not confirmed")) {
    return t.notConfirmed;
  }
  if (msg.includes("already registered") || msg.includes("already exists") || msg.includes("user_already_exists")) {
    return t.exists;
  }
  if (msg.includes("expired") || msg.includes("otp_expired")) {
    return t.expired;
  }
  if (msg.includes("token") || msg.includes("otp") || msg.includes("invalid_grant")) {
    return t.codeMismatch;
  }
  if (msg.includes("totp") || msg.includes("mfa") || msg.includes("factor")) {
    return t.totpMismatch;
  }
  if (msg.includes("rate limit") || msg.includes("too many requests")) {
    return t.rateLimit;
  }
  if (msg.includes("weak_password") || msg.includes("password should be")) {
    return t.weakPassword;
  }
  if (msg.includes("network") || msg.includes("fetch")) {
    return t.network;
  }
  return t.fallback;
}
