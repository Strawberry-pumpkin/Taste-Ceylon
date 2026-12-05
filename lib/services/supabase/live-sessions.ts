import { isUuid } from "@/lib/live-class";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { LiveSessions } from "../live-sessions";

/** Uses `public.set_class_live` (migration 6): RLS stops cooks updating published classes. */
export const supabaseLiveSessions: LiveSessions = {
  async setLive(classId, live) {
    if (!isUuid(classId)) return; // sample classes have no row
    const supabase = await createServerSupabaseClient();
    if (!supabase) return;
    const { error } = await supabase.rpc("set_class_live", { p_class_id: classId, p_live: live });
    if (error) throw new Error(error.message);
  },
};
