import { DishCard } from "@/components/DishCard";
import { getPopularRecipes } from "@/content/recipes";
import { SectionHeader } from "./SectionHeader";

// TODO(i18n): strings go through the i18n layer once it exists.

/** Phones: side-scrolling row of 200 px cards with snap. Desk: auto-fill grid. */
export function PopularDishes() {
  const recipes = getPopularRecipes();

  return (
    <section
      aria-labelledby="popular-dishes-title"
      className="mt-8 desk:mt-12 desk:px-4"
    >
      <div className="mx-auto max-w-content">
        <SectionHeader
          id="popular-dishes-title"
          title="Popular dishes"
          seeAllHref="/recipes"
          seeAllLabel="recipes"
        />

        <ul data-reveal-group className="scrollbar-none mt-3 flex snap-x snap-mandatory scroll-px-gutter gap-4 overflow-x-auto px-gutter pb-2 desk:mt-4 desk:grid desk:grid-cols-[repeat(auto-fill,minmax(var(--grid-card-min),1fr))] desk:gap-x-6 desk:gap-y-8 desk:overflow-visible desk:px-0 desk:pb-0">
          {recipes.map((recipe) => (
            <li
              key={recipe.slug}
              className="w-(--row-card-w) shrink-0 snap-start desk:w-auto"
            >
              <DishCard recipe={recipe} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
