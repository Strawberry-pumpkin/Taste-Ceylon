import Link from "next/link";
import { auth } from "@/lib/services";
import { loginHref } from "@/components/auth/RequireSession";
import { initials } from "@/lib/format";
import { fill } from "@/lib/i18n/format";
import { getMessages } from "@/lib/i18n/server";

// Lives in lib/format so client components can use it without importing this server file.
export { initials };

/** Same footprint as the avatar, shown while the session loads. */
export function AccountButtonFallback() {
  return <span aria-hidden="true" className="block size-11 shrink-0 rounded-full bg-avatar" />;
}

/**
 * Reads the session at request time: always render inside <Suspense>
 * with <AccountButtonFallback /> (Cache Components).
 */
export async function AccountButton({ profileHref = "/profile" }: { profileHref?: string }) {
  const [session, t] = await Promise.all([auth.getSession(), getMessages()]);

  if (!session) {
    return (
      <Link
        href={loginHref(profileHref)}
        className="inline-flex h-11 shrink-0 items-center whitespace-nowrap rounded-full border border-line px-4 text-base font-semibold text-ink transition-colors duration-150 hover:bg-chip"
      >
        {t.common.logIn}
      </Link>
    );
  }

  return (
    <Link
      href={profileHref}
      aria-label={fill(t.nav.yourProfile, { name: session.name })}
      className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-avatar text-base font-semibold text-ink"
    >
      <span aria-hidden="true">{initials(session.name)}</span>
    </Link>
  );
}
