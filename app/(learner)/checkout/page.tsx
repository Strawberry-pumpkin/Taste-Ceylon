import { redirect } from "next/navigation";
import { PageShell } from "@/components/layout/PageShell";
import { auth } from "@/lib/services";

export default async function CheckoutPage() {
  const session = await auth.getSession();
  if (!session) redirect(`/login?next=${encodeURIComponent("/checkout")}`);

  return <PageShell title="Checkout" />;
}
