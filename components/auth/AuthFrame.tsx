import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { RasaMark } from "@/components/layout/icons";
import { getMessages } from "@/lib/i18n/server";

type AuthFrameProps = {
  title: string;
  subtitle: string;
  photoSrc?: string;
  photoAlt?: string;
  photoCaption?: string;
  backHref?: string;
  backLabel?: string;
  badge?: string;
  children: ReactNode;
};

/**
 * Shared auth screen layout (AGENTS.md > Screens > Auth):
 * - Phones (393 x 852): photo banner over the form + 44 px round back button.
 * - Desktop (desk >= 900 px): form left, full-height photo panel right.
 */
export async function AuthFrame({
  title,
  subtitle,
  photoSrc = "/hero.jpg",
  photoAlt,
  photoCaption,
  backHref = "/",
  backLabel,
  badge,
  children,
}: AuthFrameProps) {
  const t = (await getMessages()).auth.frame;
  photoAlt ??= t.photoAlt;
  photoCaption ??= t.caption;
  backLabel ??= t.back;
  return (
    <div className="grid min-h-dvh flex-1 bg-sand desk:grid-cols-2">
      {/* Left column (and full phone column) */}
      <div className="flex min-w-0 flex-col">
        {/* Phone photo banner */}
        <div className="relative h-48 w-full overflow-hidden bg-live-bg desk:hidden">
          <Image
            src={photoSrc}
            alt={photoAlt}
            fill
            priority
            sizes="100vw"
            className="object-cover"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-b from-black/45 via-black/20 to-black/65"
          />
          <Link
            href={backHref}
            aria-label={backLabel}
            className="glass-card absolute start-4 top-[calc(env(safe-area-inset-top)+12px)] inline-flex size-11 items-center justify-center rounded-full border border-line text-ink shadow-card"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} className="size-5 rtl:-scale-x-100" aria-hidden="true">
              <path d="m15 18-6-6 6-6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </Link>
          <div className="absolute bottom-4 start-4 flex items-center gap-2.5 text-on-dark">
            <RasaMark className="size-8" />
            <span className="text-h2 text-on-dark">Rasa</span>
          </div>
        </div>

        {/* Form column */}
        <main className="mx-auto flex w-full max-w-md min-w-0 flex-1 flex-col justify-center px-gutter py-8 desk:px-8 desk:py-12">
          <div className="hidden items-center justify-between desk:flex">
            <Link href="/" className="inline-flex items-center gap-2.5 rounded-full">
              <RasaMark className="size-9" />
              <span className="text-h2 text-ink">Rasa</span>
            </Link>
            <Link
              href={backHref}
              className="inline-flex h-11 items-center rounded-full border border-line bg-card px-4 text-sm font-semibold text-ink transition-colors duration-150 hover:bg-chip"
            >
              {backLabel}
            </Link>
          </div>

          <div className="desk:mt-10">
            {badge ? (
              <span className="mb-3 inline-flex h-7 items-center rounded-tag bg-chip px-2.5 text-cap font-semibold text-ink">
                {badge}
              </span>
            ) : null}
            <h1 className="text-h1 text-ink desk:text-h1-desk">{title}</h1>
            <p className="mt-2 text-base text-mute">{subtitle}</p>
          </div>

          <div className="mt-6">{children}</div>
        </main>
      </div>

      {/* Desktop right photo panel */}
      <aside className="relative hidden overflow-hidden bg-live-bg desk:block">
        <Image
          src={photoSrc}
          alt={photoAlt}
          fill
          priority
          sizes="50vw"
          className="object-cover"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-black/15"
        />
        <div className="absolute inset-x-10 bottom-10 max-w-md text-on-dark">
          <p className="text-h2 text-on-dark">{photoCaption}</p>
          <p className="mt-2 text-sm text-on-dark-mute">
            {t.facts}
          </p>
        </div>
      </aside>
    </div>
  );
}
