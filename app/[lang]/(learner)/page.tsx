import { Suspense } from "react";

import { PHOTO_HERO_VIEWPORT } from "@/lib/photo-hero-viewport";
import { HomeHero } from "@/components/home/HomeHero";
import { ClassesThisWeek } from "@/components/home/ClassesThisWeek";
import { PopularDishes } from "@/components/home/PopularDishes";
import { WelcomeBanner } from "@/components/home/WelcomeBanner";

export const viewport = PHOTO_HERO_VIEWPORT;

export default function HomePage(props: PageProps<"/[lang]">) {
  return (
    <main className="min-w-0 flex-1 pb-12">
      <Suspense fallback={null}>
        <WelcomeBanner searchParams={props.searchParams} />
      </Suspense>
      <HomeHero />
      {/* TODO: live banner (CLAUDE.md > Screens > Home). */}
      <PopularDishes />
      <ClassesThisWeek />
    </main>
  );
}
