import type { ComponentType, SVGProps } from "react";
import type { Messages } from "@/lib/i18n/messages";
import { BookIcon, HomeIcon, ScanIcon, UserIcon, VideoIcon } from "./icons";

export type NavItem = {
  href: string;
  /** Key in messages.nav. */
  label: keyof Messages["nav"];
  /** Path prefixes that mark this item active (defaults to `href`). */
  match?: readonly string[];
};

export type TabItem = NavItem & {
  Icon: ComponentType<SVGProps<SVGSVGElement>>;
};

/** Desktop TopNav links, in order. */
export const TOP_NAV_ITEMS: readonly NavItem[] = [
  { href: "/", label: "home" },
  { href: "/recipes", label: "recipes" },
  { href: "/classes", label: "liveClasses", match: ["/classes", "/live"] },
  // Not active on /profile itself: that is the profile page (reached from the avatar), and the
  // URL path can't tell the #my-classes section apart from the rest of it.
  { href: "/profile#my-classes", label: "myClasses", match: ["/bookings"] },
  { href: "/about", label: "about" },
];

/** Desktop nav on cook screens, general first. */
export const STUDIO_NAV_ITEMS: readonly NavItem[] = [
  { href: "/studio", label: "chefStudio" },
  { href: "/studio/new", label: "newClass" },
];

/** Phone TabBar: 5 equal items. */
export const TAB_ITEMS: readonly TabItem[] = [
  { href: "/", label: "home", Icon: HomeIcon },
  { href: "/recipes", label: "recipes", Icon: BookIcon },
  { href: "/scan", label: "scan", Icon: ScanIcon },
  { href: "/classes", label: "classes", Icon: VideoIcon, match: ["/classes"] },
  { href: "/profile", label: "profile", Icon: UserIcon },
];

/** Routes where the Footer is hidden. */
export const FOOTER_HIDDEN_PREFIXES: readonly string[] = ["/live"];

export function isFooterHidden(pathname: string) {
  return FOOTER_HIDDEN_PREFIXES.some((prefix) => matchesPrefix(pathname, prefix));
}

/** Routes where the phone TabBar is hidden. */
export const TABBAR_HIDDEN_PREFIXES: readonly string[] = ["/live", "/checkout", "/bookings"];

function matchesPrefix(pathname: string, prefix: string) {
  if (prefix === "/") return pathname === "/";
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

export function isActive(item: NavItem, pathname: string | null) {
  if (pathname === null) return false;
  const prefixes = item.match ?? [item.href.split("#")[0]];
  return prefixes.some((prefix) => matchesPrefix(pathname, prefix));
}

export function isTabBarHidden(pathname: string | null) {
  if (pathname === null) return false;
  return TABBAR_HIDDEN_PREFIXES.some((prefix) => matchesPrefix(pathname, prefix));
}
