import { Suspense } from "react";
import Link from "next/link";
import { AccountButton, AccountButtonFallback } from "./AccountButton";
import { RasaMark } from "./icons";
import { StudioNavLinks, StudioNavLinksView } from "./StudioNavLinks";

// TODO(i18n): labels go through the i18n layer once it exists.

/** Desktop floating pill nav for cook screens. Phone cook screens have no nav bar. */
export function StudioNav() {
  return (
    <header className="fixed inset-x-0 top-4 z-40 hidden px-4 desk:block">
      <nav
        aria-label="Chef studio"
        className="glass-nav shadow-nav mx-auto flex h-16 max-w-content items-center gap-2 rounded-full pr-2 pl-3"
      >
        <Link
          href="/studio"
          aria-label="Rasa, chef studio"
          className="mr-2 flex shrink-0 items-center gap-2.5 rounded-full pr-2 wide:mr-4"
        >
          <RasaMark className="size-9" />
          <span className="text-h2 text-ink">Rasa</span>
        </Link>

        <Suspense fallback={<StudioNavLinksView pathname={null} />}>
          <StudioNavLinks />
        </Suspense>

        <div className="ml-auto flex shrink-0 items-center gap-2">
          <Link
            href="/"
            className="inline-flex h-11 items-center whitespace-nowrap rounded-full border border-line px-5 text-base font-semibold text-ink transition-colors duration-150 hover:bg-chip"
          >
            Exit chef mode
          </Link>
          <Suspense fallback={<AccountButtonFallback />}>
            <AccountButton profileHref="/studio/profile" />
          </Suspense>
        </div>
      </nav>
    </header>
  );
}
