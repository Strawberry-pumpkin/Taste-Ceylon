import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { safeNextPath } from "@/lib/supabase/config";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = safeNextPath(searchParams.get("next"), "/");

  if (!code) {
    return NextResponse.redirect(`${origin}/login?error=missing_code`);
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.redirect(`${origin}${next}`);
  }

  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    return NextResponse.redirect(`${origin}/login?error=auth_callback`);
  }

  const { data: userData } = await supabase.auth.getUser();
  const user = userData.user;

  if (user && next !== "/reset/new") {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role, created_at")
      .eq("id", user.id)
      .maybeSingle();

    const metaWants = user.user_metadata?.wants;
    // New Google / Apple sign-ins haven't picked learn vs teach yet -> send to short role step.
    if (profile && !metaWants && profile.role === "learner") {
      const ageMs = Date.now() - new Date(profile.created_at).getTime();
      if (ageMs < 5 * 60 * 1000) {
        const chooseUrl = new URL("/signup", origin);
        chooseUrl.searchParams.set("complete", "1");
        if (next !== "/") chooseUrl.searchParams.set("next", next);
        return NextResponse.redirect(chooseUrl);
      }
    }
  }

  return NextResponse.redirect(`${origin}${next}`);
}
