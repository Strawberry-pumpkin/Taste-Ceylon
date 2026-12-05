import { createBrowserSupabaseClient } from "@/lib/supabase/client";

// Shared by the browser-side Supabase services (scan history, saved recipes).

export function supabase() {
  const client = createBrowserSupabaseClient();
  if (!client) throw new Error("Supabase is not configured");
  return client;
}

/** The signed-in person's id, or null. RLS checks the real token on every request. */
export async function currentUserId(): Promise<string | null> {
  const { data } = await supabase().auth.getSession();
  return data.session?.user.id ?? null;
}
