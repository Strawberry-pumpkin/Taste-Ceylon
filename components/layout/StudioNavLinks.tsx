"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMessages } from "@/lib/i18n/client";
import { STUDIO_NAV_ITEMS, isActive } from "./nav-items";

/** Pure view: `pathname={null}` renders no active link (used as the Suspense fallback). */
export function StudioNavLinksView({ pathname }: { pathname: string | null }) {
  const t = useMessages().nav;
  // The most specific match wins, so "/studio/new" does not also mark "Chef studio".
  const active = STUDIO_NAV_ITEMS.findLast((item) => isActive(item, pathname));

  return (
    <ul className="flex min-w-0 items-center gap-1">
      {STUDIO_NAV_ITEMS.map((item) => (
        <li key={item.href}>
          <Link
            href={item.href}
            aria-current={item === active ? "page" : undefined}
            className={`inline-flex h-11 items-center whitespace-nowrap rounded-full px-5 text-base font-semibold transition-colors duration-150 ${
              item === active ? "bg-ink text-on-dark" : "text-mute hover:text-ink"
            }`}
          >
            {t[item.label]}
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function StudioNavLinks() {
  return <StudioNavLinksView pathname={usePathname()} />;
}
