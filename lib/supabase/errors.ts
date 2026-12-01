/**
 * Translates raw Supabase Auth / Postgres error messages into plain, user-friendly copy.
 * Never expose raw vendor error strings in the UI (PDF p.9).
 */
export function friendlyAuthError(raw: string | null | undefined): string {
  const msg = (raw ?? "").toLowerCase();
  if (!msg) return "Something went wrong. Please try again.";

  if (msg.includes("invalid login credentials") || msg.includes("invalid_credentials")) {
    return "Wrong email or password. Check your details or reset your password.";
  }
  if (msg.includes("email not confirmed")) {
    return "Confirm your email first using the 6-digit code we sent you.";
  }
  if (msg.includes("already registered") || msg.includes("already exists") || msg.includes("user_already_exists")) {
    return "An account with that email already exists. Try logging in instead.";
  }
  if (msg.includes("expired") || msg.includes("otp_expired")) {
    return "That code has expired. Request a new 6-digit code.";
  }
  if (msg.includes("token") || msg.includes("otp") || msg.includes("invalid_grant")) {
    return "That code didn't match. Check the 6 digits and try again.";
  }
  if (msg.includes("totp") || msg.includes("mfa") || msg.includes("factor")) {
    return "That 6-digit authenticator code didn't match. Wait for the next code and try again.";
  }
  if (msg.includes("rate limit") || msg.includes("too many requests")) {
    return "Too many attempts right now. Wait a minute and try again.";
  }
  if (msg.includes("weak_password") || msg.includes("password should be")) {
    return "Choose a stronger password that meets all three rules below.";
  }
  if (msg.includes("network") || msg.includes("fetch")) {
    return "Could not reach the server. Check your internet connection and try again.";
  }
  return "We couldn't complete that step. Please check your details and try again.";
}
