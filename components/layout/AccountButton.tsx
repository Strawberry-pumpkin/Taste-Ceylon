import Link from "next/link";
import { auth } from "@/lib/services";
import { loginHref } from "@/components/auth/RequireSession";

export function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const letters =
    parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : (parts[0] ?? "").slice(0, 2);
  return letters.toUpperCase();
}

/** Same footprint as the avatar, shown while the session loads. */
export function AccountButtonFallback() {
  return <span aria-hidden="true" className="block size-11 shrink-0 rounded-full bg-avatar" />;
}

/**
 * Reads the session at request time: always render inside <Suspense>
 * with <AccountButtonFallback /> (Cache Components).
 */
export async function AccountButton() {
  const session = await auth.getSession();

  if (!session) {
    return (
      <Link
        href={loginHref("/profile")}
        className="inline-flex h-11 shrink-0 items-center whitespace-nowrap rounded-full border border-line px-4 text-base font-semibold text-ink transition-colors duration-150 hover:bg-chip"
      >
        Log in
      </Link>
    );
  }

  return (
    <Link
      href="/profile"
      aria-label={`Your profile, ${session.name}`}
      className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-avatar text-base font-semibold text-ink"
    >
      <span aria-hidden="true">{initials(session.name)}</span>
    </Link>
  );
}
