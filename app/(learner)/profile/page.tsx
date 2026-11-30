import { Suspense } from "react";
import { RequireSession, loginHref } from "@/components/auth/RequireSession";
import { PageShell } from "@/components/layout/PageShell";

export default function ProfilePage() {
  return (
    <Suspense fallback={null}>
      <RequireSession signInHref={loginHref("/profile")}>
        <PageShell title="Profile" />
      </RequireSession>
    </Suspense>
  );
}
