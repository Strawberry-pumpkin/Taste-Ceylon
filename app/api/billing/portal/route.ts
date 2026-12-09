import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { loginHref } from "@/components/auth/RequireSession";
import { auth, payments } from "@/lib/services";
import { MOCK_PLAN_COOKIE } from "@/lib/services/mock/constants";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";

// "Manage subscription" posts here and is sent to Dodo's billing page (card, invoices, cancel).
// The customer id is read from the signed-in person's own profile, never from the request,
// so nobody can open someone else's billing page.

export async function POST(request: Request) {
  const origin = new URL(request.url).origin;
  const back = (status: string) => NextResponse.redirect(`${origin}/plans?billing=${status}`, 303);

  const session = await auth.getSession();
  if (!session) return NextResponse.redirect(`${origin}${loginHref("/profile")}`, 303);

  if (!payments.connected) {
    if (isSupabaseConfigured()) return back("not_connected");
    // Local preview without Supabase: "cancel" straight away so Free can be tried again.
    (await cookies()).delete(MOCK_PLAN_COOKIE);
    return NextResponse.redirect(`${origin}/profile`, 303);
  }

  const supabase = await createServerSupabaseClient();
  const { data: profile } = supabase
    ? await supabase.from("profiles").select("billing_customer_id").eq("id", session.userId).maybeSingle()
    : { data: null };
  const customerId: string | null = profile?.billing_customer_id ?? null;
  if (!customerId) return back("no_subscription");

  try {
    const { url } = await payments.createPortalLink({ customerId, returnUrl: `${origin}/profile` });
    return NextResponse.redirect(url, 303);
  } catch (error) {
    console.error("[billing] could not open the billing page", error);
    return back("error");
  }
}
