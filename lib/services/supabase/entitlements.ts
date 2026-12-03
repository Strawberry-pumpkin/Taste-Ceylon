import { isUuid } from "@/lib/live-class";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { Entitlements } from "../entitlements";

/**
 * A learner may watch with a paid (or attended) booking. RLS lets people read only their own
 * bookings, so this runs as the learner. Refunded and cancelled bookings do not count.
 */
export const supabaseEntitlements: Entitlements = {
  async canJoin(userId, classId) {
    if (!isUuid(classId)) return false; // sample classes have no bookings
    const supabase = await createServerSupabaseClient();
    if (!supabase) return false;
    const { data } = await supabase
      .from("bookings")
      .select("id")
      .eq("learner_id", userId)
      .eq("class_id", classId)
      .in("status", ["paid", "attended"])
      .limit(1);
    return (data?.length ?? 0) > 0;
  },
};
