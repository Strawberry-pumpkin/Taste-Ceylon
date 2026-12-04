"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isStaffEmail, isSupabaseConfigured, safeNextPath } from "@/lib/supabase/config";
import type { Role } from "@/lib/services/auth";
import {
  MOCK_AAL_COOKIE,
  MOCK_CITY_COOKIE,
  MOCK_COOK_STATUS_COOKIE,
  MOCK_LANG_COOKIE,
  MOCK_NAME_COOKIE,
  MOCK_ROLE_COOKIE,
  MOCK_STATUS_COOKIE,
  MOCK_SUSPENDED_REASON_COOKIE,
} from "@/lib/services/mock/constants";

const COOKIE_OPTS = {
  path: "/",
  httpOnly: true,
  sameSite: "lax" as const,
  maxAge: 60 * 60 * 24 * 7,
};

/** Server-side check for staff login domain before / alongside Supabase Auth. */
export async function validateStaffEmailAction(email: string): Promise<{ ok: boolean; error?: string }> {
  if (!isStaffEmail(email)) {
    return {
      ok: false,
      error: "Staff sign-in requires a @rasa.com or @rasa.example work email.",
    };
  }
  return { ok: true };
}

/**
 * Completes mock sign-in / sign-up when Supabase env vars are not set yet.
 * Never allows setting a staff role from regular sign-in/sign-up.
 */
export async function mockUserSessionAction(input: {
  role: "learner" | "cook";
  name?: string;
  city?: string;
  lang?: string;
}) {
  if (isSupabaseConfigured()) {
    return { ok: false, error: "Supabase is active; use email or OAuth sign-in." };
  }

  const store = await cookies();
  store.set(MOCK_ROLE_COOKIE, input.role, COOKIE_OPTS);
  store.set(MOCK_AAL_COOKIE, "aal1", COOKIE_OPTS);
  store.delete(MOCK_STATUS_COOKIE);
  store.delete(MOCK_SUSPENDED_REASON_COOKIE);
  if (input.name?.trim()) store.set(MOCK_NAME_COOKIE, input.name.trim(), COOKIE_OPTS);
  if (input.city?.trim()) store.set(MOCK_CITY_COOKIE, input.city.trim(), COOKIE_OPTS);
  if (input.lang?.trim()) store.set(MOCK_LANG_COOKIE, input.lang.trim(), COOKIE_OPTS);
  if (input.role === "cook" && !store.get(MOCK_COOK_STATUS_COOKIE)?.value) {
    store.set(MOCK_COOK_STATUS_COOKIE, "pending", COOKIE_OPTS);
  }
  return { ok: true };
}

/**
 * Completes mock staff 2FA login when Supabase env vars are not set yet.
 * Maps email prefix to moderator / support / admin role.
 */
export async function mockStaffSessionAction(input: {
  email: string;
  code: string;
}): Promise<{ ok: boolean; error?: string }> {
  if (isSupabaseConfigured()) {
    return { ok: false, error: "Use Supabase staff authentication." };
  }

  if (!isStaffEmail(input.email)) {
    return { ok: false, error: "Staff sign-in requires a @rasa.example work email." };
  }
  if (!/^\d{6}$/.test(input.code.trim())) {
    return { ok: false, error: "Enter a 6-digit authenticator code." };
  }

  const local = input.email.trim().toLowerCase().split("@")[0];
  let staffRole: Role = "admin";
  if (local.includes("mod")) staffRole = "moderator";
  else if (local.includes("support")) staffRole = "support";

  const store = await cookies();
  store.set(MOCK_ROLE_COOKIE, staffRole, COOKIE_OPTS);
  store.set(MOCK_AAL_COOKIE, "aal2", COOKIE_OPTS);
  store.delete(MOCK_STATUS_COOKIE);
  store.delete(MOCK_SUSPENDED_REASON_COOKIE);
  return { ok: true };
}

/**
 * Switches a new OAuth user from learner to cook via the security-definer become_cook() RPC.
 */
export async function becomeCookAction(nextPath = "/studio"): Promise<{ ok: boolean; error?: string }> {
  if (!isSupabaseConfigured()) {
    const store = await cookies();
    store.set(MOCK_ROLE_COOKIE, "cook", COOKIE_OPTS);
    store.set(MOCK_COOK_STATUS_COOKIE, "pending", COOKIE_OPTS);
    redirect(safeNextPath(nextPath, "/studio"));
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) return { ok: false, error: "Auth service unavailable." };

  const { error } = await supabase.rpc("become_cook");
  if (error) {
    return { ok: false, error: "Could not switch your account to a cook profile." };
  }
  await supabase.auth.refreshSession();
  redirect(safeNextPath(nextPath, "/studio"));
}

export async function signOutAction(redirectTo = "/") {
  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    await supabase?.auth.signOut();
  }
  const store = await cookies();
  for (const name of [
    MOCK_ROLE_COOKIE,
    MOCK_AAL_COOKIE,
    MOCK_NAME_COOKIE,
    MOCK_CITY_COOKIE,
    MOCK_LANG_COOKIE,
    MOCK_STATUS_COOKIE,
    MOCK_SUSPENDED_REASON_COOKIE,
  ]) {
    store.delete(name);
  }
  redirect(safeNextPath(redirectTo, "/"));
}
