import { Suspense } from "react";
import Form from "next/form";
import Link from "next/link";
import { CameraIcon, ScanIcon, SearchIcon } from "@/components/layout/icons";
import { getMessages } from "@/lib/i18n/server";
import { HomeTopBar, HomeTopBarFallback } from "./HomeTopBar";
import { ParallaxPhoto } from "./ParallaxPhoto";

/**
 * Home hero. Phones: full-bleed photo running under the status bar (it starts --hero-bleed
 * above the page top so Safari's status-bar strip shows photo, not sand), copy + search,
 * then the frosted scan card. Desk: rounded panel under the TopNav; from `wide` the
 * scan card sits to the right of the copy.
 */
export async function HomeHero() {
  const t = (await getMessages()).home;
  return (
    <section aria-labelledby="home-hero-title" data-photo-hero className="desk:px-4">
      <div className="relative isolate mx-auto -mt-(--hero-bleed) flex min-h-[calc(var(--hero-min-h)+var(--hero-bleed))] max-w-content flex-col justify-end gap-6 overflow-hidden bg-live-bg px-gutter pb-6 pt-[calc(var(--hero-bleed)+env(safe-area-inset-top)+var(--s2))] desk:mt-0 desk:min-h-(--hero-min-h) desk:rounded-r3 desk:p-14 wide:flex-row wide:items-end wide:justify-between wide:gap-8">
        <ParallaxPhoto
          src="/hero.jpg"
          alt={t.heroAlt}
          sizes="(min-width: 1250px) 1200px, 100vw"
          className="object-[72%_center] desk:object-center"
        />
        <div aria-hidden="true" className="hero-scrim absolute inset-0 -z-10" />

        {/* Phones: top bar 8 px under the status bar; mb-auto keeps the copy at the bottom.
            Desk has the TopNav instead. */}
        <div className="mb-auto desk:hidden">
          <Suspense fallback={<HomeTopBarFallback />}>
            <HomeTopBar />
          </Suspense>
        </div>

        <div className="min-w-0 max-w-(--hero-copy-max)">
          <h1
            id="home-hero-title"
            className="text-balance text-display text-on-dark desk:text-display-desk"
          >
            {t.title}
          </h1>
          <p className="mt-4 text-base text-on-dark-mute">
            {t.intro}
          </p>

          <Form action="/recipes" role="search" className="relative mt-6">
            <label htmlFor="home-search" className="sr-only">
              {t.search}
            </label>
            <SearchIcon className="pointer-events-none absolute start-4 top-1/2 z-10 size-5 -translate-y-1/2 text-on-dark" />
            <input
              id="home-search"
              type="search"
              name="q"
              placeholder={t.search}
              autoComplete="off"
              enterKeyHint="search"
              className="glass-dark h-13 w-full rounded-r1 border ps-12 pe-4 text-base text-on-dark placeholder:text-on-dark-mute"
            />
          </Form>
        </div>

        <div className="glass-card shadow-card flex w-full min-w-0 gap-4 rounded-r2 p-5 desk:max-w-(--hero-card-w) wide:shrink-0">
          <span
            aria-hidden="true"
            className="flex size-12 shrink-0 items-center justify-center rounded-btn bg-leaf text-on-dark"
          >
            <ScanIcon className="size-6" />
          </span>
          <div className="min-w-0">
            <h2 className="text-h2 text-ink">{t.identifyTitle}</h2>
            <p className="mt-1 text-sm text-mute">
              {t.identifyBody}
            </p>
            <Link
              href="/scan"
              className="mt-3 inline-flex h-11 items-center gap-2 rounded-r1 bg-leaf px-4 text-base font-semibold text-on-dark transition-colors duration-150 hover:bg-leaf-deep active:bg-leaf-deep"
            >
              <CameraIcon className="size-5" />
              {t.scanADish}
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
