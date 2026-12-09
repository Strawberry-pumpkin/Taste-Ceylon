import { isUuid } from "@/lib/live-class";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { Entitlements } from "../entitlements";

/**
 * A learner may watch with an active Pro membership (all classes) or a paid/attended booking.
 * RLS lets people read only their own profile and bookings, so this runs as the learner.
 */
export const supabaseEntitlements: Entitlements = {
  async canJoin(userId, classId) {
    if (!isUuid(classId)) return false; // sample classes have no DB row
    const supabase = await createServerSupabaseClient();
    if (!supabase) return false;

    const [{ data: profile }, { data: bookings }] = await Promise.all([
      supabase
        .from("profiles")
        .select("plan, plan_renews_at")
        .eq("id", userId)
        .maybeSingle(),
      supabase
        .from("bookings")
        .select("id")
        .eq("learner_id", userId)
        .eq("class_id", classId)
        .in("status", ["paid", "attended"])
        .limit(1),
    ]);

    const hasActivePro =
      profile?.plan === "pro" &&
      (!profile.plan_renews_at || new Date(profile.plan_renews_at) > new Date());
    if (hasActivePro) return true;

    return (bookings?.length ?? 0) > 0;
  },
};
