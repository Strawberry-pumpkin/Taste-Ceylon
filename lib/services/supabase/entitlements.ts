import { isUuid } from "@/lib/live-class";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { Entitlements } from "../entitlements";

/**
 * Who may watch: admins (every class), people with an active Pro membership (every class), and
 * people with a paid or attended booking (that class). The class's own cook joins as the cook.
 * RLS lets people read only their own profile and bookings, so this runs as the person.
 */
export const supabaseEntitlements: Entitlements = {
  async canJoin(userId, classId) {
    if (!isUuid(classId)) return false; // sample classes have no DB row
    const supabase = await createServerSupabaseClient();
    if (!supabase) return false;

    const [{ data: profile }, { data: bookings }, { data: claimsData }] = await Promise.all([
      supabase
        .from("profiles")
        .select("role, plan, plan_renews_at")
        .eq("id", userId)
        .maybeSingle(),
      supabase
        .from("bookings")
        .select("id")
        .eq("learner_id", userId)
        .eq("class_id", classId)
        .in("status", ["paid", "attended"])
        .limit(1),
      supabase.auth.getClaims(),
    ]);

    // Admins are enrolled in every class. The role comes from the signed token (set by the access
    // token hook from user_roles), the same source the rest of the app uses; a profile row that
    // says "admin" also counts. Moderators and support staff are not enrolled.
    // TODO(product): confirm admin only, not every staff role.
    const claimRole = (claimsData?.claims as Record<string, unknown> | undefined)?.user_role;
    if (claimRole === "admin" || profile?.role === "admin") return true;

    const hasActivePro =
      profile?.plan === "pro" &&
      (!profile.plan_renews_at || new Date(profile.plan_renews_at) > new Date());
    if (hasActivePro) return true;

    return (bookings?.length ?? 0) > 0;
  },
};
