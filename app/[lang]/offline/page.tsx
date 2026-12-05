import type { Metadata } from "next";
import Link from "next/link";
import { RasaMark } from "@/components/layout/icons";
import { getMessages } from "@/lib/i18n/server";
import { TryAgainButton } from "./TryAgainButton";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getMessages()).offline.title, robots: { index: false } };
}

/**
 * Shown by the service worker (public/sw.js) when there's no connection and the page
 * hasn't been opened before. Cached at install, so it must not depend on the session:
 * it renders outside AppChrome (no TabBar or account button).
 */
export default async function OfflinePage() {
  const t = (await getMessages()).offline;
  return (
    <main className="flex min-h-dvh flex-1 flex-col items-center justify-center px-gutter py-14 text-center">
      <RasaMark className="size-14" />
      <h1 className="mt-6 text-h1 desk:text-h1-desk">{t.title}</h1>
      <p className="mt-3 max-w-sm text-base text-mute">
        {t.body}
      </p>
      <div className="mt-8 flex w-full max-w-sm flex-col gap-3">
        <TryAgainButton label={t.tryAgain} />
        <Link
          href="/"
          className="inline-flex h-13 items-center justify-center rounded-btn border border-line px-4 text-base font-semibold text-ink transition-colors duration-150 hover:bg-chip active:bg-chip"
        >
          {t.goHome}
        </Link>
      </div>
    </main>
  );
}
