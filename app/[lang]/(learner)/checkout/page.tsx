import { Suspense } from "react";
import { RequireSession, loginHref } from "@/components/auth/RequireSession";
import { PageShell } from "@/components/layout/PageShell";
import { getMessages } from "@/lib/i18n/server";

export default async function CheckoutPage() {
  return (
    <Suspense fallback={null}>
      <RequireSession signInHref={loginHref("/checkout")}>
        <PageShell title={(await getMessages()).pages.checkout} />
      </RequireSession>
    </Suspense>
  );
}
