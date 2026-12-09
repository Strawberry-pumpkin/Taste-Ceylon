import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { BookIcon, ChevronRightIcon, ScanIcon } from "@/components/layout/icons";
import { RECIPES } from "@/content/recipes";
import { fill, plural } from "@/lib/i18n/format";
import type { Messages } from "@/lib/i18n/messages";
import { getLang, getMessages } from "@/lib/i18n/server";
import { SectionIntro } from "./SectionIntro";

type Way = {
  id: string;
  title: string;
  body: string;
  cta: string;
  href: string;
  image: string;
  imageAlt: string;
  /** What sits on top of the photo: a badge, the scanner frame, the live caption. */
  overlay: ReactNode;
};

/** White pill badge on a photo. */
function PhotoBadge({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <span className="glass-card absolute start-4 top-4 inline-flex h-8 items-center gap-2 rounded-full px-3 text-sm font-semibold text-ink">
      {icon}
      {children}
    </span>
  );
}

function ways(t: Messages["about"]["ways"], live: string, lang: string): readonly Way[] {
  const match = new Intl.NumberFormat(lang, { style: "percent" }).format(0.92);
  return [
  {
    id: "recipes",
    title: t.recipesTitle,
    body: t.recipesBody,
    cta: t.recipesCta,
    href: "/recipes",
    image: "/rice.jpg",
    imageAlt: t.recipesAlt,
    overlay: (
      <PhotoBadge icon={<BookIcon className="size-4" />}>
        {plural(lang, RECIPES.length, t.recipeCount)}
      </PhotoBadge>
    ),
  },
  {
    id: "scan",
    title: t.scanTitle,
    body: t.scanBody,
    cta: t.scanCta,
    href: "/scan",
    image: "/kottu.jpg",
    imageAlt: t.scanAlt,
    overlay: (
      <>
        {/* Scanner frame around the dish (illustration of a scan result). */}
        <span
          aria-hidden="true"
          className="absolute inset-x-[22%] bottom-[8%] top-[18%] rounded-r1 border-2 border-dashed border-on-dark"
        />
        <PhotoBadge icon={<ScanIcon className="size-4" />}>{fill(t.scanBadge, { percent: match })}</PhotoBadge>
      </>
    ),
  },
  {
    id: "live",
    title: t.liveTitle,
    body: t.liveBody,
    cta: t.liveCta,
    href: "/classes",
    image: "/live.jpg",
    imageAlt: t.liveAlt,
    overlay: (
      <>
        <span className="absolute start-4 top-4 inline-flex h-7 items-center gap-1.5 rounded-badge bg-alert px-2.5 text-cap font-semibold text-on-dark">
          <span aria-hidden="true" className="size-1.5 rounded-full bg-on-dark" />
          {live}
        </span>
        {/* Sample caption: original Sinhala over the translation (CaptionBar style). */}
        <p className="absolute inset-x-3 bottom-3 rounded-r1 bg-(--caption-bg) px-3 py-2 backdrop-blur-md">
          <span lang="si" className="block truncate font-si text-cap text-on-dark-mute">
            දැන් ගම්මිරිස්, සුදුළූණු, ඉඟුරු එකට අඹරගන්න.
          </span>
          <span className="block text-sm font-semibold text-on-dark desk:text-base">
            {t.sampleCaption}
          </span>
        </p>
      </>
    ),
  },
  ];
}

/**
 * About: "Three ways into Sri Lankan cooking". Three photo feature cards
 * (recipes, scanner, live classes). Phones stack them; desk shows three columns.
 * The whole card is the link; it lifts on hover and on keyboard focus.
 */
export async function WaysIn() {
  const [lang, messages] = await Promise.all([getLang(), getMessages()]);
  const t = messages.about.ways;
  return (
    <section
      aria-labelledby="ways-in-title"
      className="mx-auto w-full max-w-content py-12 desk:py-20"
    >
      <SectionIntro
        id="ways-in-title"
        title={t.title}
        intro={t.intro}
      />

      <ul data-reveal-group className="mt-8 grid gap-5 px-gutter desk:grid-cols-3 desk:gap-6">
        {ways(t, messages.live.live, lang).map((way) => (
          <li key={way.id} className="min-w-0">
            <article className="relative flex h-full flex-col overflow-hidden rounded-r2 border border-line bg-card shadow-card transition-transform duration-(--dur-rise) ease-standard hover:-translate-y-1 has-focus-visible:-translate-y-1">
              <div className="relative aspect-8/5 overflow-hidden bg-live-bg">
                <Image
                  src={way.image}
                  alt={way.imageAlt}
                  fill
                  sizes="(min-width: 900px) 400px, 100vw"
                  className="object-cover"
                />
                {way.overlay}
              </div>

              <div className="flex flex-1 flex-col p-6">
                <h3 className="text-h2 text-ink">{way.title}</h3>
                <p className="mt-2 text-base text-mute">{way.body}</p>
                {/* Stretched link: its ::after covers the whole card. */}
                <Link
                  href={way.href}
                  className="mt-auto inline-flex min-h-11 items-center gap-1 self-start pt-4 text-base font-semibold text-leaf after:absolute after:inset-0 hover:underline"
                >
                  {way.cta}
                  <ChevronRightIcon className="size-4 rtl:-scale-x-100" />
                </Link>
              </div>
            </article>
          </li>
        ))}
      </ul>
    </section>
  );
}
