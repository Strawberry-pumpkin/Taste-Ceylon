import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { loginHref } from "@/components/auth/RequireSession";
import { auth, payments } from "@/lib/services";
import { MOCK_PLAN_COOKIE } from "@/lib/services/mock/constants";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";

// "Upgrade to Pro" on /plans posts here. Learners only; the plan changes when Dodo's webhook
// confirms the payment, not when the person comes back.

export async function POST(request: Request) {
  const origin = new URL(request.url).origin;
  const back = (status: string) => NextResponse.redirect(`${origin}/plans?checkout=${status}`, 303);

  const session = await auth.getSession();
  if (!session) return NextResponse.redirect(`${origin}${loginHref("/plans")}`, 303);
  if (session.role !== "learner") return back("learners_only");
  if (session.status === "suspended") return back("error");
  if (session.plan === "pro") return back("already_pro");

  if (!payments.connected) {
    if (isSupabaseConfigured()) return back("not_connected");
    // Local preview without Supabase: switch the mock user to Pro.
    (await cookies()).set(MOCK_PLAN_COOKIE, "pro", { path: "/", httpOnly: true, sameSite: "lax" });
    return back("done");
  }

  const supabase = await createServerSupabaseClient();
  const { data: profile } = supabase
    ? await supabase.from("profiles").select("billing_customer_id").eq("id", session.userId).maybeSingle()
    : { data: null };

  try {
    const { url } = await payments.createProCheckout({
      userId: session.userId,
      email: session.email ?? null,
      name: session.name,
      customerId: profile?.billing_customer_id ?? null,
      returnUrl: `${origin}/plans?checkout=done`,
    });
    return NextResponse.redirect(url, 303);
  } catch (error) {
    console.error("[billing] could not start checkout", error);
    return back("error");
  }
}
