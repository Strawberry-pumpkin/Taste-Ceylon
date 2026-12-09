import { PHOTO_HERO_VIEWPORT } from "@/lib/photo-hero-viewport";
import { AboutHero } from "@/components/about/AboutHero";
import { FairToCooks } from "@/components/about/FairToCooks";
import { LanguageBand } from "@/components/about/LanguageBand";
import { PlansBand } from "@/components/about/PlansBand";
import { RegionTiles } from "@/components/about/RegionTiles";
import { WaysIn } from "@/components/about/WaysIn";
import { getMessages } from "@/lib/i18n/server";

export const viewport = PHOTO_HERO_VIEWPORT;

export async function generateMetadata() {
  return { title: (await getMessages()).about.metaTitle };
}

export default function AboutPage() {
  return (
    <main className="min-w-0 flex-1">
      <AboutHero />
      <WaysIn />
      {/* TODO: 4 tinted step cards (between WaysIn and RegionTiles). */}
      <RegionTiles />
      {/* TODO: 4 sample cooks (between RegionTiles and FairToCooks). */}
      <FairToCooks />
      <PlansBand />
      <LanguageBand />
      {/* TODO: FAQ + help card, contact,
          "Ready to cook?" band (CLAUDE.md > Screens > About). */}
    </main>
  );
}
