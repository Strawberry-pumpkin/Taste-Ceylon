import { PHOTO_HERO_VIEWPORT } from "@/lib/photo-hero-viewport";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ClassRowCard } from "@/components/ClassRowCard";
import { ClockIcon, UsersIcon, VideoIcon } from "@/components/layout/icons";
import { LearnLiveButton } from "@/components/recipe/LearnLiveButton";
import { RecipeHeroActions } from "@/components/recipe/RecipeHeroActions";
import { RecipeTabs } from "@/components/recipe/RecipeTabs";
import { SpiceMeter } from "@/components/SpiceMeter";
import { Tag } from "@/components/ui/Tag";
import { getClassesForRecipe, type LiveClass } from "@/content/classes";
import { getRecipeDetail } from "@/content/recipe-details";
import { RECIPES } from "@/content/recipes";
import { formatDuration } from "@/lib/format";
import { fill } from "@/lib/i18n/format";
import { getLang, getMessages } from "@/lib/i18n/server";

// Every recipe is prerendered at build time; any other slug hits notFound() below.
export function generateStaticParams() {
  return RECIPES.map((r) => ({ slug: r.slug }));
}

function getRecipe(slug: string) {
  const recipe = RECIPES.find((r) => r.slug === slug);
  const detail = recipe && getRecipeDetail(slug);
  return recipe && detail ? { recipe, detail } : null;
}

export const viewport = PHOTO_HERO_VIEWPORT;

export async function generateMetadata(props: PageProps<"/[lang]/recipes/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const found = getRecipe(slug);
  if (!found) return {};
  return {
    title: `${found.recipe.name} (${found.recipe.subtitle})`,
    description: found.detail.description,
  };
}

const GRID =
  "desk:grid desk:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] desk:items-start desk:gap-12";

/**
 * Not async: `params` is awaited inside <Suspense> (Cache Components). The 9 recipes from
 * generateStaticParams are still fully prerendered; any other slug gets the skeleton shell
 * instantly, then streams in (or not-found).
 */
export default function RecipePage(props: PageProps<"/[lang]/recipes/[slug]">) {
  return (
    // Phones: bottom padding clears the sticky "Learn it live" bar.
    <main className="mx-auto w-full max-w-content min-w-0 flex-1 pb-28 desk:px-gutter desk:pb-16">
      <Suspense fallback={<RecipeSkeleton />}>
        <RecipeContent params={props.params} />
      </Suspense>
    </main>
  );
}

async function RecipeContent({ params }: { params: PageProps<"/[lang]/recipes/[slug]">["params"] }) {
  const { slug } = await params;
  const found = getRecipe(slug);
  if (!found) notFound();
  const { recipe, detail } = found;
  const classes = getClassesForRecipe(slug);
  const [lang, messages] = await Promise.all([getLang(), getMessages()]);
  const t = messages.recipe;

  return (
      <div className={GRID}>
        {/* Left: photo + intro */}
        <div className="min-w-0">
          <div className="relative aspect-square overflow-hidden bg-chip desk:rounded-r3">
            <Image
              src={recipe.image}
              alt={recipe.imageAlt}
              fill
              priority
              sizes="(min-width: 1250px) 540px, (min-width: 900px) 45vw, 100vw"
              className="object-cover"
            />
            <RecipeHeroActions slug={recipe.slug} name={recipe.name} />
          </div>

          <div className="px-gutter pt-5 desk:px-0 desk:pt-8">
            <h1 className="text-h1 text-ink desk:text-h1-desk">{recipe.name}</h1>
            <p className="mt-1.5 text-sm text-mute">
              <span lang="si" className="font-si text-base font-medium text-ink">
                {recipe.nameSi}
              </span>
              <span aria-hidden="true"> · </span>
              <span className="sr-only">, </span>
              {recipe.subtitle}
            </p>

            <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-mute">
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <ClockIcon className="size-4" />
                <span className="sr-only">{messages.cards.time} </span>
                {formatDuration(recipe.totalMinutes, lang)}
              </span>
              <span>
                <span className="sr-only">{messages.cards.spice} </span>
                <SpiceMeter level={recipe.spice} />
              </span>
              <span className="inline-flex items-center gap-1.5">
                <UsersIcon className="size-4" />
                {fill(t.serves, { count: detail.serves })}
              </span>
            </p>

            <p className="mt-4 text-base text-ink">{detail.description}</p>

            <ul aria-label={t.dietAllergens} className="mt-4 flex flex-wrap gap-2">
              {detail.tags.map((tag) => (
                <li key={tag}>
                  <Tag>{tag}</Tag>
                </li>
              ))}
            </ul>

            <LearnLiveButton hasClasses={classes.length > 0} />
          </div>
        </div>

        {/* Right: Ingredients · Method · Classes */}
        <div data-reveal className="mt-8 min-w-0 px-gutter desk:mt-0 desk:px-0">
          <RecipeTabs
            detail={detail}
            classCount={classes.length}
            classesPanel={<ClassesPanel dishName={recipe.name} classes={classes} />}
          />
        </div>
      </div>
  );
}

/** Same layout as the recipe, in quiet chip blocks, so nothing jumps when it streams in. */
async function RecipeSkeleton() {
  const t = (await getMessages()).recipe;
  const block = "rounded-r1 bg-chip";
  return (
    <div aria-busy="true" aria-label={t.loading} className={`animate-pulse ${GRID}`}>
      <div className="min-w-0">
        <div className="aspect-square bg-chip desk:rounded-r3" />
        <div className="px-gutter pt-5 desk:px-0 desk:pt-8">
          <div className={`h-9 w-3/5 ${block}`} />
          <div className={`mt-3 h-4 w-2/5 ${block}`} />
          <div className={`mt-4 h-4 w-1/2 ${block}`} />
          <div className={`mt-5 h-16 w-full ${block}`} />
        </div>
      </div>
      <div className="mt-8 min-w-0 px-gutter desk:mt-0 desk:px-0">
        <div className="h-13 rounded-btn bg-chip" />
        <div className="mt-4 h-96 rounded-r2 bg-chip" />
      </div>
    </div>
  );
}

async function ClassesPanel({
  dishName,
  classes,
}: {
  dishName: string;
  classes: readonly LiveClass[];
}) {
  const t = (await getMessages()).recipe;
  if (classes.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-r2 border border-dashed border-line px-6 py-10 text-center">
        <VideoIcon className="size-8 text-mute" />
        <p className="text-base font-semibold text-ink">{fill(t.noClassesTitle, { dish: dishName })}</p>
        <p className="max-w-xs text-sm text-mute">
          {t.noClassesBody}
        </p>
        <Link
          href="/classes"
          className="inline-flex min-h-11 items-center px-2 text-base font-semibold text-leaf hover:underline"
        >
          {t.seeAllClasses}
        </Link>
      </div>
    );
  }

  return (
    <>
      <p className="text-sm text-mute">
        {fill(t.classesIntro, { dish: dishName })}
      </p>
      <ul data-reveal-group className="mt-3 grid gap-3">
        {classes.map((c) => (
          <li key={c.id} className="min-w-0">
            <ClassRowCard liveClass={c} />
          </li>
        ))}
      </ul>
    </>
  );
}
