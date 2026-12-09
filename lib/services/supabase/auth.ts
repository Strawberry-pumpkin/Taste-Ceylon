import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { Auth, Role, Session } from "../auth";

const VALID_ROLES: readonly Role[] = ["learner", "cook", "moderator", "support", "admin"];

function asRole(value: unknown): Role {
  return typeof value === "string" && (VALID_ROLES as readonly string[]).includes(value)
    ? (value as Role)
    : "learner";
}

export const supabaseAuth: Auth = {
  async getSession(): Promise<Session | null> {
    const supabase = await createServerSupabaseClient();
    if (!supabase) return null;

    const [{ data: claimsData }, { data: userData }] = await Promise.all([
      supabase.auth.getClaims(),
      supabase.auth.getUser(),
    ]);

    const user = userData.user;
    if (!user) return null;

    const claims = claimsData?.claims as Record<string, unknown> | undefined;
    const claimRole = claims?.user_role;
    const claimAal = claims?.aal === "aal2" ? "aal2" : "aal1";

    const [{ data: profile }, { data: staffRoleRow }] = await Promise.all([
      supabase
        .from("profiles")
        .select("full_name, avatar_url, role, caption_lang, city, status, suspended_reason, plan, plan_renews_at, plan_status, plan_cancel_at_period_end")
        .eq("id", user.id)
        .maybeSingle(),
      supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", user.id)
        .maybeSingle(),
    ]);

    const resolvedRole = asRole(claimRole ?? staffRoleRow?.role ?? profile?.role ?? "learner");
    const fallbackName =
      typeof user.user_metadata?.full_name === "string" && user.user_metadata.full_name.trim()
        ? user.user_metadata.full_name.trim()
        : user.email?.split("@")[0] || "Rasa member";

    return {
      userId: user.id,
      name: profile?.full_name?.trim() || fallbackName,
      role: resolvedRole,
      email: user.email ?? undefined,
      captionLang: profile?.caption_lang ?? "en",
      city: profile?.city ?? null,
      avatarUrl: profile?.avatar_url ?? null,
      status: profile?.status === "suspended" ? "suspended" : "active",
      suspendedReason: profile?.suspended_reason ?? null,
      aal: claimAal,
      // Same rule as current_plan() in SQL: Pro counts only while it is paid up.
      plan:
        profile?.plan === "pro" &&
        (!profile.plan_renews_at || new Date(profile.plan_renews_at) > new Date())
          ? "pro"
          : "free",
      planRenewsAt: profile?.plan_renews_at ?? null,
      planStatus: profile?.plan_status ?? null,
      planCancelAtPeriodEnd: profile?.plan_cancel_at_period_end ?? false,
    };
  },
};
