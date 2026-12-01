import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/lib/services";
import type { Role } from "@/lib/services/auth";
import { SuspendedNotice } from "./SuspendedNotice";

type RequireSessionProps = {
  /** Where signed-out visitors go, e.g. `/login?next=%2Fprofile`. */
  signInHref: string;
  /** Roles allowed in; omit to allow any signed-in person. */
  allow?: (role: Role) => boolean;
  /** Where signed-in people without an allowed role go. */
  deniedHref?: string;
  /** Require two-factor (aal2) authentication, e.g. for /admin. */
  requireAal2?: boolean;
  children: ReactNode;
};

/**
 * Reads the session at request time, so always render it inside <Suspense>
 * (Cache Components cannot prerender a session read).
 */
export async function RequireSession({
  signInHref,
  allow,
  deniedHref = "/",
  requireAal2 = false,
  children,
}: RequireSessionProps) {
  const session = await auth.getSession();
  if (!session) redirect(signInHref);
  if (session.status === "suspended") {
    return <SuspendedNotice reason={session.suspendedReason} userEmail={session.email} />;
  }
  if (allow && !allow(session.role)) redirect(deniedHref);
  if (requireAal2 && session.aal !== "aal2") redirect(signInHref);
  return <>{children}</>;
}

export function loginHref(next: string) {
  return `/login?next=${encodeURIComponent(next)}`;
}
