import { Suspense } from "react";
import { RequireSession } from "@/components/auth/RequireSession";
import { isStaff } from "@/lib/services/auth";

export default function AdminLayout({ children }: LayoutProps<"/[lang]/admin">) {
  // Grouped 248 px sidebar on desk; section chips on phones.
  return (
    <Suspense fallback={null}>
      <RequireSession
        signInHref="/staff/login"
        allow={isStaff}
        deniedHref="/staff/login"
        requireAal2
      >
        {children}
      </RequireSession>
    </Suspense>
  );
}
