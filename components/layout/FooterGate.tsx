"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { isFooterHidden } from "./nav-items";

/** Renders the (server-rendered) footer except on routes that hide it (Live). */
export function FooterGate({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  return isFooterHidden(pathname) ? null : <>{children}</>;
}
