import { Suspense } from "react";
import { RequireSession, loginHref } from "@/components/auth/RequireSession";

export default function CookLayout({ children }: LayoutProps<"/">) {
  // Cook screens have no TabBar.
  return (
    <Suspense fallback={null}>
      <RequireSession signInHref={loginHref("/studio")} allow={(role) => role === "cook"}>
        {children}
      </RequireSession>
    </Suspense>
  );
}
