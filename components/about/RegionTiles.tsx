import Image from "next/image";
import type { Messages } from "@/lib/i18n/messages";
import { getMessages } from "@/lib/i18n/server";
import { SectionIntro } from "./SectionIntro";

type RegionId = keyof Messages["about"]["regions"]["dishes"];

type Region = {
  id: RegionId;
  area: keyof Messages["about"]["regions"]["areas"];
  /** Tag fill; every one carries white text at >= 4.5:1. */
  tagClass: string;
  image: string;
};

const REGIONS: readonly Region[] = [
  {
    id: "jaffna",
    area: "north",
    tagClass: "bg-(--amber-deep)",
    image: "/hoppers.jpg",
  },
  {
    id: "kandy",
    area: "hill",
    tagClass: "bg-leaf",
    image: "/milkRice.jpg",
  },
  {
    // Cinnamon here is a deliberate exception to "cinnamon = actions only" (see CLAUDE.md).
    id: "colombo",
    area: "west",
    tagClass: "bg-cinnamon",
    image: "/kottu.jpg",
  },
  {
    id: "galle",
    area: "south",
    tagClass: "bg-blue",
    image: "/fishambul.jpg",
  },
  {
    id: "batticaloa",
    area: "east",
    tagClass: "bg-plum",
    image: "/string.jpg",
  },
];

/**
 * About: "Every region, its own kitchen". Five photo tiles (not links).
 * Phones: side-scroll with snap, 200 px tiles so the next one peeks. Desk: five columns.
 */
export async function RegionTiles() {
  const about = (await getMessages()).about;
  const t = about.regions;
  return (
    <section
      aria-labelledby="regions-title"
      className="mx-auto w-full max-w-content py-12 desk:py-20"
    >
      <SectionIntro
        id="regions-title"
        title={t.title}
        intro={t.intro}
      />

      <ul
        data-reveal-group
        // Keyboard users can focus the row and scroll it with the arrow keys on phones.
        tabIndex={0}
        aria-label={t.label}
        className="scrollbar-none mt-8 flex snap-x snap-mandatory scroll-px-gutter gap-3 overflow-x-auto px-gutter desk:grid desk:grid-cols-5 desk:gap-4 desk:overflow-visible"
      >
        {REGIONS.map((region) => (
          <li
            key={region.id}
            className="relative isolate aspect-4/5 w-(--row-card-w) shrink-0 snap-start overflow-hidden rounded-r2 bg-live-bg desk:w-auto desk:min-w-0"
          >
            <Image
              src={region.image}
              alt={t.alts[region.id]}
              fill
              sizes="(min-width: 1250px) 230px, (min-width: 900px) 20vw, 200px"
              className="-z-20 object-cover"
            />
            <div aria-hidden="true" className="absolute inset-0 -z-10 bg-(image:--tile-scrim)" />

            <div className="absolute inset-x-0 bottom-0 p-4 desk:p-5">
              <span
                className={`inline-flex h-7 items-center rounded-full px-3 text-sm font-semibold text-on-dark ${region.tagClass}`}
              >
                {t.areas[region.area]}
              </span>
              <h3 className="mt-2 text-h2 text-on-dark">{about.cities[region.id]}</h3>
              <p className="mt-1 text-sm text-on-dark-mute">{t.dishes[region.id]}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
