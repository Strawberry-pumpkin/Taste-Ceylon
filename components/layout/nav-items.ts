import type { ComponentType, SVGProps } from "react";
import { BookIcon, HomeIcon, ScanIcon, UserIcon, VideoIcon } from "./icons";

// TODO(i18n): labels go through the i18n layer once it exists.

export type NavItem = {
  href: string;
  label: string;
  /** Path prefixes that mark this item active (defaults to `href`). */
  match?: readonly string[];
};

export type TabItem = NavItem & {
  Icon: ComponentType<SVGProps<SVGSVGElement>>;
};

/** Desktop TopNav links, in order. */
export const TOP_NAV_ITEMS: readonly NavItem[] = [
  { href: "/", label: "Home" },
  { href: "/recipes", label: "Recipes" },
  { href: "/classes", label: "Live classes", match: ["/classes", "/live"] },
  // Not active on /profile itself: that is the profile page (reached from the avatar), and the
  // URL path can't tell the #my-classes section apart from the rest of it.
  { href: "/profile#my-classes", label: "My classes", match: ["/bookings"] },
  { href: "/about", label: "About" },
];

/** Desktop nav on cook screens, general first. */
export const STUDIO_NAV_ITEMS: readonly NavItem[] = [
  { href: "/studio", label: "Chef studio" },
  { href: "/studio/new", label: "New class" },
];

/** Phone TabBar: 5 equal items. */
export const TAB_ITEMS: readonly TabItem[] = [
  { href: "/", label: "Home", Icon: HomeIcon },
  { href: "/recipes", label: "Recipes", Icon: BookIcon },
  { href: "/scan", label: "Scan", Icon: ScanIcon },
  { href: "/classes", label: "Classes", Icon: VideoIcon, match: ["/classes"] },
  { href: "/profile", label: "Profile", Icon: UserIcon },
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
