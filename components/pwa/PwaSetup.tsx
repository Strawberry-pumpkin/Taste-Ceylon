"use client";

import { useEffect } from "react";
import { startInstallCapture } from "@/lib/install-prompt";

/**
 * Root-level PWA wiring (renders nothing): registers public/sw.js and starts listening for
 * the browser's install prompt so the Menu's "Install the app" row can use it.
 * The service worker is production only; in `next dev` it would cache hot-reloaded code.
 */
export function PwaSetup() {
  useEffect(() => {
    startInstallCapture();

    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker
      .register("/sw.js", { scope: "/", updateViaCache: "none" })
      .catch((error: unknown) => console.error("[PwaSetup] service worker failed", error));
  }, []);

  return null;
}
