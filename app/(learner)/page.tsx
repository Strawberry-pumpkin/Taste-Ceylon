import { PHOTO_HERO_VIEWPORT } from "@/lib/photo-hero-viewport";
import { HomeHero } from "@/components/home/HomeHero";
import { ClassesThisWeek } from "@/components/home/ClassesThisWeek";
import { PopularDishes } from "@/components/home/PopularDishes";

export const viewport = PHOTO_HERO_VIEWPORT;

export default function HomePage() {
  return (
    <main className="min-w-0 flex-1 pb-12">
      <HomeHero />
      {/* TODO: live banner (CLAUDE.md > Screens > Home). */}
      <PopularDishes />
      <ClassesThisWeek />
    </main>
  );
}
