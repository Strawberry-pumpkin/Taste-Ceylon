import Image from "next/image";
import { SriLankaMap } from "./SriLankaMap";

// TODO(i18n): strings go through the i18n layer once it exists.

/**
 * Figures come from the product rules in CLAUDE.md: captions in 12 languages,
 * cooks are paid 85%, class recordings are kept for 7 days.
 */
const FIGURES = [
  { value: "12", label: "caption languages" },
  { value: "85%", label: "of every class goes to the cook" },
  { value: "7 days", label: "to replay each class" },
] as const;

/**
 * About hero. Full-bleed food photo with a white Sri Lanka outline and city pins,
 * one giant headline and three big figures (no paragraphs).
 * Phones: runs under the status bar; the map is a faint backdrop top-right.
 * Phones: starts --hero-bleed above the page top so the photo fills Safari's status-bar strip.
 * Desk: runs under the floating TopNav (cancels AppChrome's top padding); map on the right.
 */
export function AboutHero() {
  return (
    <section
      aria-labelledby="about-hero-title"
      data-photo-hero
      className="relative isolate -mt-(--hero-bleed) overflow-hidden bg-live-bg desk:-mt-24"
    >
      <Image
        src="/hero.jpg"
        alt=""
        fill
        sizes="100vw"
        loading="eager"
        fetchPriority="high"
        className="-z-20 object-cover object-[72%_center] desk:object-center"
      />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-(image:--about-scrim) desk:bg-(image:--about-scrim-desk)" />

      <div className="relative mx-auto flex min-h-[calc(var(--about-hero-min-h)+var(--hero-bleed))] max-w-content flex-col justify-end px-gutter pb-10 pt-[calc(var(--hero-bleed)+env(safe-area-inset-top)+var(--s8))] desk:min-h-(--about-hero-min-h-desk) desk:pb-14 desk:pt-40">
        <SriLankaMap className="absolute right-gutter top-[calc(var(--hero-bleed)+env(safe-area-inset-top)+var(--s5))] w-(--about-map-w) opacity-(--about-map-opacity) desk:top-1/2 desk:w-(--about-map-w-desk) desk:-translate-y-1/2 desk:opacity-100 wide:right-14" />

        <h1
          id="about-hero-title"
          className="relative max-w-(--about-headline-max) text-mega text-on-dark desk:text-mega-desk"
        >
          Sri Lankan home cooking, taught by the people who cook it.
        </h1>

        <dl className="relative mt-8 grid max-w-(--about-stats-max) grid-cols-3 gap-4 border-t border-on-dark-line pt-6 desk:mt-12 desk:gap-8 desk:pt-10">
          {FIGURES.map((figure) => (
            <div key={figure.label} className="flex min-w-0 flex-col-reverse justify-end gap-2">
              <dt className="text-sm text-on-dark-mute desk:text-base">{figure.label}</dt>
              <dd className="text-stat text-on-dark desk:text-stat-desk">{figure.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
