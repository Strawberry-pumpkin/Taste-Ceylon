import "server-only";
import { SCANS_PER_MONTH, type Plan } from "@/lib/pricing";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { Session } from "./auth";
import type { ScanQuota } from "./dish-recognizer";

// Scanning calls a paid AI API, so it needs an account. Each account gets
// SCANS_PER_MONTH[plan] scans each calendar month (Free 10, Plus 50), counted on the server.

/** Without Supabase (local preview): counts in server memory, reset on restart. */
const memory = new Map<string, number>();
const thisMonth = () => new Date().toISOString().slice(0, 7);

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
