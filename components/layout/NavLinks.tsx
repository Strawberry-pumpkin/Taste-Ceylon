"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMessages } from "@/lib/i18n/client";
import { TOP_NAV_ITEMS, isActive } from "./nav-items";

/** Pure view: `pathname={null}` renders no active link (used as the Suspense fallback). */
export function NavLinksView({ pathname }: { pathname: string | null }) {
  const t = useMessages().nav;
  return (
    <ul
      data-nav-row
      className="scrollbar-none flex min-w-0 items-center gap-0.5 overflow-x-auto wide:gap-1"
    >
      {TOP_NAV_ITEMS.map((item) => {
        const active = isActive(item, pathname);
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`inline-flex h-11 items-center whitespace-nowrap rounded-full px-3.5 text-base font-semibold transition-colors duration-150 wide:px-5 ${
                active ? "bg-ink text-on-dark" : "text-mute hover:text-ink"
              }`}
            >
              {t[item.label]}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function NavLinks() {
  return <NavLinksView pathname={usePathname()} />;
}
