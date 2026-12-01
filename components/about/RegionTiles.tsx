import Image from "next/image";
import { SectionIntro } from "./SectionIntro";

// TODO(i18n): strings go through the i18n layer once it exists.

type Region = {
  city: string;
  area: string;
  /** Tag fill; every one carries white text at >= 4.5:1. */
  tagClass: string;
  dishes: string;
  image: string;
  imageAlt: string;
};

const REGIONS: readonly Region[] = [
  {
    city: "Jaffna",
    area: "North",
    tagClass: "bg-(--amber-deep)",
    dishes: "Crab curry, odiyal kool, hoppers",
    image: "/hoppers.jpg",
    imageAlt: "Egg hoppers with crisp lacy edges",
  },
  {
    city: "Kandy",
    area: "Hill country",
    tagClass: "bg-leaf",
    dishes: "Kiribath, kavum, festival sweets",
    image: "/milkRice.jpg",
    imageAlt: "Diamonds of kiribath (milk rice) with lunu miris",
  },
  {
    // Cinnamon here is a deliberate exception to "cinnamon = actions only" (see CLAUDE.md).
    city: "Colombo",
    area: "West",
    tagClass: "bg-cinnamon",
    dishes: "Kottu, short eats, lamprais",
    image: "/kottu.jpg",
    imageAlt: "A plate of chicken kottu roti",
  },
  {
    city: "Galle",
    area: "South",
    tagClass: "bg-blue",
    dishes: "Ambul thiyal, pol sambol",
    image: "/fishambul.jpg",
    imageAlt: "Dark, sour fish ambul thiyal in a clay pot",
  },
  {
    city: "Batticaloa",
    area: "East",
    tagClass: "bg-plum",
    dishes: "Tamil home cooking, seafood",
    image: "/string.jpg",
    imageAlt: "Nests of string hoppers on a woven tray",
  },
];

/**
 * About: "Every region, its own kitchen". Five photo tiles (not links).
 * Phones: side-scroll with snap, 200 px tiles so the next one peeks. Desk: five columns.
 */
export function RegionTiles() {
  return (
    <section
      aria-labelledby="regions-title"
      className="mx-auto w-full max-w-content py-12 desk:py-20"
    >
      <SectionIntro
        id="regions-title"
        title="Every region, its own kitchen"
        intro="Learn the dishes each part of the island is known for, from the people who grew up cooking them."
      />

      <ul
        data-reveal-group
        // Keyboard users can focus the row and scroll it with the arrow keys on phones.
        tabIndex={0}
        aria-label="Regions"
        className="scrollbar-none mt-8 flex snap-x snap-mandatory scroll-px-gutter gap-3 overflow-x-auto px-gutter desk:grid desk:grid-cols-5 desk:gap-4 desk:overflow-visible"
      >
        {REGIONS.map((region) => (
          <li
            key={region.city}
            className="relative isolate aspect-4/5 w-(--row-card-w) shrink-0 snap-start overflow-hidden rounded-r2 bg-live-bg desk:w-auto desk:min-w-0"
          >
            <Image
              src={region.image}
              alt={region.imageAlt}
              fill
              sizes="(min-width: 1250px) 230px, (min-width: 900px) 20vw, 200px"
              className="-z-20 object-cover"
            />
            <div aria-hidden="true" className="absolute inset-0 -z-10 bg-(image:--tile-scrim)" />

            <div className="absolute inset-x-0 bottom-0 p-4 desk:p-5">
              <span
                className={`inline-flex h-7 items-center rounded-full px-3 text-sm font-semibold text-on-dark ${region.tagClass}`}
              >
                {region.area}
              </span>
              <h3 className="mt-2 text-h2 text-on-dark">{region.city}</h3>
              <p className="mt-1 text-sm text-on-dark-mute">{region.dishes}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
