import "server-only";
import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { GUEST_SCANS_PER_DAY, SCANS_PER_MONTH, type Plan } from "@/lib/pricing";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { Session } from "./auth";
import type { ScanQuota } from "./dish-recognizer";

// Scanning calls a paid AI API, so everyone has an allowance, counted on the server:
// - Guests (not signed in): GUEST_SCANS_PER_DAY a day, per network address (a salted hash of
//   it, never the raw IP).
// - Signed-in accounts: SCANS_PER_MONTH[plan] each calendar month (Free 30, Plus 500).

export { GUEST_SCANS_PER_DAY };

// Set GUEST_SCAN_SALT in .env.local (any long random string) so the stored keys can't be
// matched back to addresses. The fallback only keeps local development working.
const SALT = process.env.GUEST_SCAN_SALT ?? "rasa-guest-scan";

/** Without Supabase (local preview): counts in server memory, reset on restart. */
const memory = new Map<string, number>();
const today = () => new Date().toISOString().slice(0, 10);
const thisMonth = () => new Date().toISOString().slice(0, 7);

/** Who the guest is: the first address in x-forwarded-for (set by the host's proxy). */
async function guestKey(): Promise<string> {
  const h = await headers();
  const ip =
    h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip")?.trim() || "local";
  return createHash("sha256").update(`${SALT}:${ip}`).digest("hex");
}

const guestQuota = (remaining: number): ScanQuota => ({
  remaining,
  limit: GUEST_SCANS_PER_DAY,
  tier: "guest",
});

/** Free scans a guest has left today, without using one. */
export async function guestScansLeft(): Promise<ScanQuota> {
  const key = await guestKey();
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    const used = memory.get(`guest:${today()}:${key}`) ?? 0;
    return guestQuota(Math.max(0, GUEST_SCANS_PER_DAY - used));
  }
  const { data, error } = await supabase.rpc("guest_scans_left", {
    p_key: key,
    p_limit: GUEST_SCANS_PER_DAY,
  });
  if (error) throw error;
  return guestQuota(Number(data));
}

/**
 * Uses one guest scan. Returns what is left after it, or null when the guest has none left
 * today (then don't scan). Throws if the counter can't be reached: no AI call without it.
 */
export async function claimGuestScan(): Promise<ScanQuota | null> {
  const key = await guestKey();
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    const k = `guest:${today()}:${key}`;
    const used = memory.get(k) ?? 0;
    if (used >= GUEST_SCANS_PER_DAY) return null;
    memory.set(k, used + 1);
    return guestQuota(GUEST_SCANS_PER_DAY - used - 1);
  }
  const { data, error } = await supabase.rpc("claim_guest_scan", {
    p_key: key,
    p_limit: GUEST_SCANS_PER_DAY,
  });
  if (error) throw error;
  const remaining = Number(data);
  return remaining < 0 ? null : guestQuota(remaining);
}

const asPlan = (value: unknown): Plan => (value === "plus" ? "plus" : "free");

/** Scans a signed-in person has left this month, without using one. */
export async function userScansLeft(session: Session): Promise<ScanQuota> {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    const plan = asPlan(session.plan);
    const limit = SCANS_PER_MONTH[plan];
    const used = memory.get(`user:${thisMonth()}:${session.userId}`) ?? 0;
    return { remaining: Math.max(0, limit - used), limit, tier: plan };
  }
  // The database decides the plan and limit; the session is not trusted for this.
  const { data, error } = await supabase.rpc("user_scans_left").single<{
    plan: string;
    scan_limit: number;
    remaining: number;
  }>();
  if (error) throw error;
  return { remaining: Number(data.remaining), limit: Number(data.scan_limit), tier: asPlan(data.plan) };
}

/**
 * Uses one of the signed-in person's monthly scans. Returns what is left after it, or null
 * when this month's scans are used up. Throws if the counter can't be reached.
 */
export async function claimUserScan(session: Session): Promise<ScanQuota | null> {
  const plan = asPlan(session.plan);
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    const limit = SCANS_PER_MONTH[plan];
    const k = `user:${thisMonth()}:${session.userId}`;
    const used = memory.get(k) ?? 0;
    if (used >= limit) return null;
    memory.set(k, used + 1);
    return { remaining: limit - used - 1, limit, tier: plan };
  }
  const { data, error } = await supabase.rpc("claim_user_scan");
  if (error) throw error;
  const remaining = Number(data);
  // The limit shown is the session's plan; the database already enforced the real one.
  return remaining < 0 ? null : { remaining, limit: SCANS_PER_MONTH[plan], tier: plan };
}
