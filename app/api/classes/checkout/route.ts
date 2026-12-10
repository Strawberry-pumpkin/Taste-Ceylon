import { NextResponse } from "next/server";
import { loginHref } from "@/components/auth/RequireSession";
import { startClassCheckout } from "@/lib/class-purchase";
import { isUuid } from "@/lib/live-class";
import { auth } from "@/lib/services";

// "Buy this class" on /classes/[id] posts here with the class id. The booking is added when
// Dodo's webhook confirms the payment, not when the person comes back.

export async function POST(request: Request) {
  const origin = new URL(request.url).origin;
  const form = await request.formData().catch(() => null);
  const classId = String(form?.get("classId") ?? "");
  if (!isUuid(classId)) return NextResponse.redirect(`${origin}/classes`, 303);

  const back = (status: string) => NextResponse.redirect(`${origin}/classes/${classId}?checkout=${status}`, 303);

  const session = await auth.getSession();
  if (!session) return NextResponse.redirect(`${origin}${loginHref(`/classes/${classId}`)}`, 303);
  if (session.status === "suspended") return back("error");

  try {
    const result = await startClassCheckout(session, classId, `${origin}/classes/${classId}?checkout=done`);
    if ("url" in result) return NextResponse.redirect(result.url, 303);
    return back(result.error);
  } catch (error) {
    console.error("[class-checkout] could not start checkout", error);
    return back("error");
  }
}
