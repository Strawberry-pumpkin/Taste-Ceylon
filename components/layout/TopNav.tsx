import { Suspense } from "react";
import Link from "next/link";
import { getMessages } from "@/lib/i18n/server";
import { AccountButton, AccountButtonFallback } from "./AccountButton";
import { FitNav } from "./FitNav";
import { CameraIcon, RasaMark } from "./icons";
import { LanguageMenu } from "./LanguageMenu";
import { NavLinks, NavLinksView } from "./NavLinks";

/**
 * Desktop (desk, >= 900 px) floating pill nav. Phones use <TabBar /> instead.
 * TODO: shrink the pill 64 -> 56 px after scrolling (CLAUDE.md, Motion > Scroll).
 */
export async function TopNav() {
  const t = await getMessages();
  return (
    <header className="fixed inset-x-0 top-4 z-40 hidden px-4 desk:block">
      <FitNav
        aria-label={t.nav.main}
        className="glass-nav shadow-nav mx-auto flex h-16 max-w-content items-center gap-2 rounded-full ps-3 pe-2"
      >
        <Link
          href="/"
          aria-label={t.common.homeLabel}
          className="me-2 flex shrink-0 items-center gap-2.5 rounded-full pe-2 wide:me-4"
        >
          <RasaMark className="size-9" />
          <span className="text-h2 text-ink">Rasa</span>
        </Link>

        <Suspense fallback={<NavLinksView pathname={null} />}>
          <NavLinks />
        </Suspense>

        <div className="ms-auto flex shrink-0 items-center gap-2">
          <Link
            href="/signup?role=cook"
            className="hidden h-11 items-center whitespace-nowrap rounded-full px-4 text-base font-semibold text-mute transition-colors duration-150 hover:text-ink wide:inline-flex group-data-fit1/nav:hidden"
          >
            {t.nav.teachOnRasa}
          </Link>

          <LanguageMenu />

          <Link
            href="/scan"
            aria-label={t.nav.scanADish}
            className="inline-flex h-11 items-center gap-2 whitespace-nowrap rounded-full bg-cinnamon px-5 text-base font-semibold text-on-dark group-data-fit3/nav:px-3"
          >
            <CameraIcon className="size-5" />
            <span className="group-data-fit3/nav:sr-only">{t.nav.scanADish}</span>
          </Link>

          <Suspense fallback={<AccountButtonFallback />}>
            <AccountButton />
          </Suspense>
        </div>
      </FitNav>
    </header>
  );
}
