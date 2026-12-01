import type { Metadata } from "next";
import Link from "next/link";
import { RasaMark } from "@/components/layout/icons";
import { TryAgainButton } from "./TryAgainButton";

// TODO(i18n): strings go through the i18n layer once it exists.

export const metadata: Metadata = {
  title: "You're offline",
  robots: { index: false },
};

/**
 * Shown by the service worker (public/sw.js) when there's no connection and the page
 * hasn't been opened before. Cached at install, so it must not depend on the session:
 * it renders outside AppChrome (no TabBar or account button).
 */
export default function OfflinePage() {
  return (
    <main className="flex min-h-dvh flex-1 flex-col items-center justify-center px-gutter py-14 text-center">
      <RasaMark className="size-14" />
      <h1 className="mt-6 text-h1 desk:text-h1-desk">You&rsquo;re offline</h1>
      <p className="mt-3 max-w-sm text-base text-mute">
        Check your connection and try again. Pages you&rsquo;ve opened before still work
        offline.
      </p>
      <div className="mt-8 flex w-full max-w-sm flex-col gap-3">
        <TryAgainButton />
        <Link
          href="/"
          className="inline-flex h-13 items-center justify-center rounded-btn border border-line px-4 text-base font-semibold text-ink transition-colors duration-150 hover:bg-chip active:bg-chip"
        >
          Go to Home
        </Link>
      </div>
    </main>
  );
}
