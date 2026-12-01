"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { TAB_ITEMS, isActive, isTabBarHidden } from "./nav-items";

/** The centre tab: a raised cinnamon circle (cinnamon = scan actions). */
const SCAN_HREF = "/scan";

/**
 * Phone TabBar: a floating "liquid glass" pill (iOS 26 style), inset from the screen edges
 * and sitting just above the home indicator. Active tabs get a soft capsule; Scan rises
 * out of the pill as a cinnamon circle.
 * Pure view: `pathname={null}` renders no active tab (used as the Suspense fallback).
 */
export function TabBarView({ pathname }: { pathname: string | null }) {
  if (isTabBarHidden(pathname)) return null;

  return (
    <>
      {/* Spacer so page content can scroll clear of the floating pill. */}
      <div aria-hidden="true" className="h-[calc(var(--tabbar-space)+var(--s3))] desk:hidden" />
      <nav
        aria-label="Main"
        className="glass-tab shadow-tab fixed inset-x-(--tabbar-inset) bottom-(--tabbar-gap) z-40 rounded-full desk:hidden"
      >
        <ul className="grid h-(--tabbar-h) grid-cols-5 px-1.5">
          {TAB_ITEMS.map(({ Icon, ...item }) => {
            const active = isActive(item, pathname);
            const scan = item.href === SCAN_HREF;
            return (
              <li key={item.href} className="flex min-w-0 items-center">
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`flex h-[calc(var(--tabbar-h)-var(--s2)*2)] w-full min-w-0 flex-col items-center justify-center gap-0.5 rounded-full text-tab transition-colors duration-150 ${
                    active ? "text-leaf" : "text-ink"
                  } ${active && !scan ? "bg-(--tab-active-bg)" : ""}`}
                >
                  {scan ? (
                    // Same 24 px slot as the other icons, so the labels line up; the circle
                    // sits on the slot's bottom edge and rises out of the pill.
                    <span className="relative size-6">
                      <span className="absolute bottom-0 left-1/2 flex size-(--tab-scan) -translate-x-1/2 items-center justify-center rounded-full border-2 border-card bg-cinnamon text-on-dark shadow-scan transition-transform duration-150 ease-standard active:scale-95">
                        <Icon className="size-7" />
                      </span>
                    </span>
                  ) : (
                    <Icon className="size-6" />
                  )}
                  <span className="max-w-full truncate px-1">
                    {item.label}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}

export function TabBar() {
  return <TabBarView pathname={usePathname()} />;
}
