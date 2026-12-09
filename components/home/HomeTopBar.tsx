import Link from "next/link";
import { loginHref } from "@/components/auth/RequireSession";
import { initials } from "@/components/layout/AccountButton";
import { fill } from "@/lib/i18n/format";
import { getMessages } from "@/lib/i18n/server";
import { auth } from "@/lib/services";
import { HomeMenu } from "./HomeMenu";

const HOME_LOGIN = loginHref("/");

/** Same footprint as the bar, shown while the session loads. */
export function HomeTopBarFallback() {
  return (
    <div className="flex items-center gap-3">
      <span aria-hidden="true" className="block size-11 shrink-0 rounded-full bg-avatar" />
      <div className="ms-auto">
        <HomeMenu logInHref={HOME_LOGIN} />
      </div>
    </div>
  );
}

/**
 * Phone Home hero bar: avatar + "Ayubowan, <first name>", then language and menu buttons.
 * Reads the session at request time: render inside <Suspense> with <HomeTopBarFallback />.
 */
export async function HomeTopBar() {
  const [session, t] = await Promise.all([auth.getSession(), getMessages()]);

  return (
    <div className="flex items-center gap-3">
      {session ? (
        <>
          <Link
            href="/profile"
            aria-label={fill(t.nav.yourProfile, { name: session.name })}
            className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-avatar text-base font-semibold text-ink"
          >
            <span aria-hidden="true">{initials(session.name)}</span>
          </Link>
          <p className="min-w-0">
            <span className="block text-sm text-on-dark-mute">{t.home.greeting}</span>
            <span className="block truncate text-base font-semibold text-on-dark">
              {session.name.trim().split(/\s+/)[0]}
            </span>
          </p>
        </>
      ) : (
        <Link
          href={HOME_LOGIN}
          className="glass-dark inline-flex h-11 shrink-0 items-center rounded-full border px-4 text-base font-semibold text-on-dark"
        >
          {t.common.logIn}
        </Link>
      )}
      <div className="ms-auto">
        <HomeMenu logInHref={session ? null : HOME_LOGIN} />
      </div>
    </div>
  );
}
