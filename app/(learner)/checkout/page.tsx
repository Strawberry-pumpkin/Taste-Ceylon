import { Suspense } from "react";
import { RequireSession, loginHref } from "@/components/auth/RequireSession";
import { PageShell } from "@/components/layout/PageShell";

export default function CheckoutPage() {
  return (
    <Suspense fallback={null}>
      <RequireSession signInHref={loginHref("/checkout")}>
        <PageShell title="Checkout" />
      </RequireSession>
    </Suspense>
  );
}
