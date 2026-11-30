import { Suspense } from "react";
import Link from "next/link";
import { AccountButton, AccountButtonFallback } from "./AccountButton";
import { CameraIcon, RasaMark } from "./icons";
import { LanguageMenu } from "./LanguageMenu";
import { NavLinks, NavLinksView } from "./NavLinks";

/**
 * Desktop (desk, >= 900 px) floating pill nav. Phones use <TabBar /> instead.
 * TODO: shrink the pill 64 -> 56 px after scrolling (CLAUDE.md, Motion > Scroll).
 */
export function TopNav() {
  return (
    <header className="fixed inset-x-0 top-4 z-40 hidden px-4 desk:block">
      <nav
        aria-label="Main"
        className="glass-nav shadow-nav mx-auto flex h-16 max-w-content items-center gap-2 rounded-full pl-3 pr-2"
      >
        <Link
          href="/"
          aria-label="Rasa, home"
          className="mr-2 flex shrink-0 items-center gap-2.5 rounded-full pr-2 wide:mr-4"
        >
          <RasaMark className="size-9" />
          <span className="text-h2 text-ink">Rasa</span>
        </Link>

        <Suspense fallback={<NavLinksView pathname={null} />}>
          <NavLinks />
        </Suspense>

        <div className="ml-auto flex shrink-0 items-center gap-2">
          <Link
            href="/signup?role=cook"
            className="hidden h-11 items-center whitespace-nowrap rounded-full px-4 text-base font-semibold text-mute transition-colors duration-150 hover:text-ink wide:inline-flex"
          >
            Teach on Rasa
          </Link>

          <LanguageMenu />

          <Link
            href="/scan"
            className="inline-flex h-11 items-center gap-2 whitespace-nowrap rounded-full bg-cinnamon px-5 text-base font-semibold text-on-dark"
          >
            <CameraIcon className="size-5" />
            Scan a dish
          </Link>

          <Suspense fallback={<AccountButtonFallback />}>
            <AccountButton />
          </Suspense>
        </div>
      </nav>
    </header>
  );
}
