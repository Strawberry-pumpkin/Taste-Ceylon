"use client";

import { useDeferredValue, useId, useMemo, useState } from "react";
import { DishCard } from "@/components/DishCard";
import { HeartIcon, SearchIcon } from "@/components/layout/icons";
import { Chip } from "@/components/ui/Chip";
import {
  RECIPE_CATEGORIES,
  type Recipe,
  type RecipeCategory,
} from "@/content/recipes";
import { useSavedRecipes } from "@/lib/saved-recipes";
import { SaveButton } from "./SaveButton";

// TODO(i18n): strings go through the i18n layer once it exists.

type Filter = "all" | "saved" | RecipeCategory;

/** Lower case, no accents, single spaces: "  Kíribath " -> "kiribath". */
function normalise(text: string) {
  return text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/\s+/g, " ").trim();
}

function matches(recipe: Recipe, query: string) {
  if (!query) return true;
  const haystack = normalise(
    [recipe.name, recipe.subtitle, recipe.nameSi, ...recipe.keyIngredients].join(" "),
  );
  // Every word must appear somewhere: "coconut rice" finds Kiribath.
  return query.split(" ").every((word) => haystack.includes(word));
}

/** Recipes screen: title + count, search, category chips (incl. Saved) and the dish grid. */
export function RecipeBrowser({ recipes }: { recipes: readonly Recipe[] }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const { saved, toggle } = useSavedRecipes();
  const deferredQuery = useDeferredValue(query);
  const searchId = useId();

  const visible = useMemo(() => {
    const q = normalise(deferredQuery);
    return recipes.filter((r) => {
      if (filter === "saved" && !saved.includes(r.slug)) return false;
      if (filter !== "all" && filter !== "saved" && !r.categories.includes(filter)) return false;
      return matches(r, q);
    });
  }, [recipes, filter, saved, deferredQuery]);

  const count = `${visible.length} ${visible.length === 1 ? "dish" : "dishes"}`;

  return (
    <>
      <div className="flex items-baseline justify-between gap-4">
        <h1 className="text-h1 text-ink desk:text-h1-desk">Recipes</h1>
        <p aria-live="polite" className="shrink-0 text-sm text-mute tabular-nums">
          {count}
        </p>
      </div>

      <div role="search" className="relative mt-4 desk:mt-5">
        <label htmlFor={searchId} className="sr-only">
          Search dishes or ingredients
        </label>
        <SearchIcon
          className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-mute"
        />
        <input
          id={searchId}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search dishes or ingredients"
          autoComplete="off"
          enterKeyHint="search"
          className="h-13 w-full rounded-r1 border border-line bg-card pr-4 pl-12 text-base text-ink shadow-card placeholder:text-mute focus-visible:border-ink"
        />
      </div>

      {/* Phones: side-scrolling row that runs to the screen edges. Desk: wraps. */}
      <div
        role="group"
        aria-label="Filter recipes"
        className="scrollbar-none -mx-gutter mt-4 flex snap-x snap-mandatory scroll-px-gutter gap-2 overflow-x-auto px-gutter py-1 desk:mx-0 desk:flex-wrap desk:gap-3 desk:overflow-visible desk:px-0"
      >
        <Chip selected={filter === "all"} onClick={() => setFilter("all")}>
          All
        </Chip>
        <Chip
          selected={filter === "saved"}
          onClick={() => setFilter("saved")}
          icon={<HeartIcon className="size-4" />}
        >
          Saved
        </Chip>
        {RECIPE_CATEGORIES.map((c) => (
          <Chip key={c.id} selected={filter === c.id} onClick={() => setFilter(c.id)}>
            {c.label}
          </Chip>
        ))}
      </div>

      {visible.length > 0 ? (
        <ul className="mt-5 grid grid-cols-2 gap-x-4 gap-y-6 desk:grid-cols-[repeat(auto-fill,minmax(var(--grid-card-min),1fr))] desk:gap-x-5 desk:gap-y-8">
          {visible.map((recipe) => {
            const isSaved = saved.includes(recipe.slug);
            return (
              <li key={recipe.slug} className="min-w-0">
                <DishCard
                  recipe={recipe}
                  subtitle="en"
                  sizes="(min-width: 900px) 240px, 50vw"
                  action={
                    <SaveButton
                      recipeName={recipe.name}
                      saved={isSaved}
                      onToggle={() => toggle(recipe.slug)}
                    />
                  }
                />
              </li>
            );
          })}
        </ul>
      ) : (
        <EmptyState
          saved={filter === "saved" && !deferredQuery.trim()}
          onReset={() => {
            setQuery("");
            setFilter("all");
          }}
        />
      )}
    </>
  );
}

function EmptyState({ saved, onReset }: { saved: boolean; onReset: () => void }) {
  return (
    <div className="mt-10 flex flex-col items-center gap-3 rounded-r2 border border-dashed border-line px-6 py-12 text-center">
      {saved ? (
        <>
          <HeartIcon className="size-8 text-mute" />
          <p className="text-base font-semibold text-ink">No saved recipes yet</p>
          <p className="max-w-xs text-sm text-mute">
            Tap the heart on a dish to keep it here.
          </p>
        </>
      ) : (
        <>
          <SearchIcon className="size-8 text-mute" />
          <p className="text-base font-semibold text-ink">No dishes match</p>
          <p className="max-w-xs text-sm text-mute">Try another dish or ingredient.</p>
        </>
      )}
      <button
        type="button"
        onClick={onReset}
        className="inline-flex min-h-11 items-center px-2 text-base font-semibold text-leaf hover:underline"
      >
        Show all recipes
      </button>
    </div>
  );
}
