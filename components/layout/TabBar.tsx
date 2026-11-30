"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { TAB_ITEMS, isActive, isTabBarHidden } from "./nav-items";

/** Pure view: `pathname={null}` renders no active tab (used as the Suspense fallback). */
export function TabBarView({ pathname }: { pathname: string | null }) {
  if (isTabBarHidden(pathname)) return null;

  return (
    <>
      {/* Spacer so page content can scroll clear of the fixed bar. */}
      <div aria-hidden="true" className="h-[calc(var(--tabbar-row)+var(--tabbar-pad)+env(safe-area-inset-bottom))] desk:hidden" />
      <nav
        aria-label="Main"
        className="glass-tab fixed inset-x-0 bottom-0 z-40 border-t border-line pb-[calc(var(--tabbar-pad)+env(safe-area-inset-bottom))] desk:hidden"
      >
        <ul className="grid grid-cols-5">
          {TAB_ITEMS.map(({ Icon, ...item }) => {
            const active = isActive(item, pathname);
            return (
              <li key={item.href} className="min-w-0">
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`flex h-(--tabbar-row) flex-col items-center justify-center gap-0.5 text-tab ${
                    active ? "text-leaf" : "text-tab-idle"
                  }`}
                >
                  <Icon className="size-6" />
                  <span className="truncate">{item.label}</span>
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
