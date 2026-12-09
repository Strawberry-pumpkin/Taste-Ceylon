"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  useEffect,
  useRef,
  type ChangeEvent,
  type ComponentProps,
  type MouseEvent,
} from "react";
import { useMessages } from "@/lib/i18n/client";
import { setPendingScan } from "@/lib/pending-scan";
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
  const t = useMessages().nav;
  if (isTabBarHidden(pathname)) return null;

  return (
    <>
      {/* Spacer so page content can scroll clear of the floating pill. */}
      <div aria-hidden="true" className="h-[calc(var(--tabbar-space)+var(--s3))] desk:hidden" />
      <nav
        aria-label={t.main}
        className="glass-tab shadow-tab fixed inset-x-(--tabbar-inset) bottom-(--tabbar-gap) z-40 rounded-full desk:hidden"
      >
        <ul className="grid h-(--tabbar-h) grid-cols-5 px-1.5">
          {TAB_ITEMS.map(({ Icon, ...item }) => {
            const active = isActive(item, pathname);
            const scan = item.href === SCAN_HREF;
            const TabLink = scan ? ScanTabLink : Link;
            // The Scan tab is told whether we're already on /scan, rather than reading
            // usePathname() itself: it also renders in the Suspense fallback (pathname null),
            // where Cache Components can't read the URL while prerendering.
            const scanProps = scan ? { onScanPage: pathname === SCAN_HREF } : {};
            return (
              <li key={item.href} className="flex min-w-0 items-center">
                <TabLink
                  {...scanProps}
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
                    {t[item.label]}
                  </span>
                </TabLink>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}

/**
 * The Scan tab. On touch devices (phones, tablets) a tap opens the back camera straight away;
 * the photo is handed to the scan page, which scans it on arrival. Cancelling the camera goes
 * to the scan page instead, so Upload and the samples stay one tap away. With a mouse (a narrow
 * desktop window) it stays a plain link, since `capture` would only open a file picker there.
 */
function ScanTabLink({
  href,
  onClick,
  onScanPage = false,
  ...props
}: ComponentProps<typeof Link> & { onScanPage?: boolean }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);

  // React has no onCancel for file inputs; the native event fires when the camera is dismissed.
  useEffect(() => {
    const element = input.current;
    if (!element) return;
    const onCancel = () => {
      if (!onScanPage) router.push(SCAN_HREF);
    };
    element.addEventListener("cancel", onCancel);
    return () => element.removeEventListener("cancel", onCancel);
  }, [onScanPage, router]);

  function openCamera(event: MouseEvent<HTMLAnchorElement>) {
    onClick?.(event);
    if (event.defaultPrevented || !input.current) return;
    if (!window.matchMedia("(pointer: coarse)").matches) return; // mouse: follow the link
    event.preventDefault();
    // Must run inside the tap itself: browsers only open the camera from a user gesture.
    input.current.click();
  }

  function onPhoto(event: ChangeEvent<HTMLInputElement>) {
    const photo = event.target.files?.[0];
    event.target.value = ""; // so the same photo can be picked again
    if (!photo) return;
    setPendingScan(photo);
    if (!onScanPage) router.push(SCAN_HREF);
  }

  return (
    <>
      <Link href={href} onClick={openCamera} {...props} />
      <input
        ref={input}
        type="file"
        accept="image/*"
        capture="environment"
        tabIndex={-1}
        aria-hidden="true"
        onChange={onPhoto}
        className="hidden"
      />
    </>
  );
}

export function TabBar() {
  return <TabBarView pathname={usePathname()} />;
}
