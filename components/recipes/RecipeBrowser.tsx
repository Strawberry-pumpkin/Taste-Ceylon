"use client";

import { useDeferredValue, useId, useMemo, useState } from "react";
import { DishCard } from "@/components/DishCard";
import { CameraIcon, HeartIcon, SearchIcon } from "@/components/layout/icons";
import { Chip } from "@/components/ui/Chip";
import {
  RECIPE_CATEGORIES,
  type Recipe,
  type RecipeCategory,
} from "@/content/recipes";
import { useLang, useMessages } from "@/lib/i18n/client";
import { fill, plural } from "@/lib/i18n/format";
import { useSavedRecipes } from "@/lib/saved-recipes";
import { useScanHistory } from "@/lib/use-scan-history";
import { SaveButton } from "./SaveButton";
import { ScannedDishes } from "./ScannedDishes";
import { UndoToast } from "./UndoToast";

type Filter = "all" | "saved" | "scanned" | RecipeCategory;

/** Lower case, no accents, single spaces: "  Kíribath " -> "kiribath". */
function normalise(text: string) {
  return text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/\s+/g, " ").trim();
}

/** Every word must appear somewhere: "coconut rice" finds Kiribath. */
function matches(fields: readonly string[], query: string) {
  if (!query) return true;
  const haystack = normalise(fields.join(" "));
  return query.split(" ").every((word) => haystack.includes(word));
}

/**
 * Recipes screen: title + count, search, chips (All, Saved, Scanned, categories), then
 * - All (no search): "Scanned dishes" preview row, then "All recipes" grid
 * - Scanned: every scan (search filters scans too)
 * - anything else: the filtered recipe grid
 */
export function RecipeBrowser({
  recipes,
  signedIn,
  initialFilter = "all",
}: {
  recipes: readonly Recipe[];
  /** Scanned dishes (chip, preview row, list) are only shown to signed-in people. */
  signedIn: boolean;
  /** Chip selected on arrival, e.g. "scanned" from /recipes?view=scanned. */
  initialFilter?: Filter;
}) {
  const t = useMessages().recipes;
  const lang = useLang();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>(initialFilter);
  const { saved, toggle } = useSavedRecipes();
  const scans = useScanHistory(signedIn);
  const deferredQuery = useDeferredValue(query);
  const searchId = useId();

  const visible = useMemo(() => {
    const q = normalise(deferredQuery);
    return recipes.filter((r) => {
      if (filter === "saved" && !saved.includes(r.slug)) return false;
      const category = filter === "all" || filter === "saved" || filter === "scanned" ? null : filter;
      if (category && !r.categories.includes(category)) return false;
      return matches([r.name, r.subtitle, r.nameSi, ...r.keyIngredients], q);
    });
  }, [recipes, filter, saved, deferredQuery]);

  const visibleScans = useMemo(() => {
    const q = normalise(deferredQuery);
    return (
      scans.records?.filter((s) =>
        matches([s.result.name, s.result.sinhalaName, ...s.result.ingredients], q),
      ) ?? null
    );
  }, [scans.records, deferredQuery]);

  const scannedView = signedIn && filter === "scanned";
  const showPreview = signedIn && filter === "all" && !deferredQuery.trim();
  const n = scannedView ? (visibleScans?.length ?? 0) : visible.length;
  const count = plural(lang, n, t.count);

  return (
    <>
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-h1 text-ink desk:text-h1-desk">{t.title}</h1>
        <p aria-live="polite" className="shrink-0 text-sm text-mute tabular-nums">
          {count}
        </p>
      </div>

      <div role="search" className="relative mt-4 desk:mt-5">
        <label htmlFor={searchId} className="sr-only">
          {t.search}
        </label>
        <SearchIcon
          className="pointer-events-none absolute top-1/2 start-4 size-5 -translate-y-1/2 text-mute"
        />
        <input
          id={searchId}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t.search}
          autoComplete="off"
          enterKeyHint="search"
          className="h-13 w-full rounded-r1 border border-line bg-card pe-4 ps-12 text-base text-ink shadow-card placeholder:text-mute focus-visible:border-ink"
        />
      </div>

      {/* Phones: side-scrolling row that runs to the screen edges. Desk: wraps. */}
      <div
        role="group"
        aria-label={t.filter}
        className="scrollbar-none -mx-gutter mt-4 flex snap-x snap-mandatory scroll-px-gutter gap-2 overflow-x-auto px-gutter py-1 desk:mx-0 desk:flex-wrap desk:gap-3 desk:overflow-visible desk:px-0"
      >
        <Chip selected={filter === "all"} onClick={() => setFilter("all")}>
          {t.all}
        </Chip>
        <Chip
          selected={filter === "saved"}
          onClick={() => setFilter("saved")}
          icon={<HeartIcon className="size-4" />}
        >
          {t.saved}
        </Chip>
        {signedIn ? (
          <Chip
            selected={scannedView}
            onClick={() => setFilter("scanned")}
            icon={<CameraIcon className="size-4" />}
          >
            {t.scanned}
          </Chip>
        ) : null}
        {RECIPE_CATEGORIES.map((c) => (
          <Chip key={c.id} selected={filter === c.id} onClick={() => setFilter(c.id)}>
            {t.categories[c.id]}
          </Chip>
        ))}
      </div>

      {scannedView || showPreview ? (
        <ScannedDishes
          records={scannedView ? visibleScans : scans.records}
          total={scans.records?.length ?? 0}
          now={scans.loadedAt}
          mode={scannedView ? "all" : "preview"}
          onSeeAll={() => setFilter("scanned")}
          onRemove={scans.remove}
          query={deferredQuery.trim()}
        />
      ) : null}

      {scans.pendingRemoval ? (
        <UndoToast
          key={scans.pendingRemoval.id}
          message={fill(t.removed, { name: scans.pendingRemoval.result.name })}
          undoLabel={t.undo}
          onUndo={scans.undoRemove}
        />
      ) : scans.removeError ? (
        <UndoToast
          message={fill(t.removeFailed, { name: scans.removeError })}
          onDismiss={scans.clearRemoveError} />
      ) : null}

      {scannedView ? null : (
        <section aria-labelledby={showPreview ? "all-recipes-title" : undefined}>
          {showPreview ? (
            <h2 id="all-recipes-title" className="mt-8 text-h2 text-ink desk:mt-10">
              {t.allRecipes}
            </h2>
          ) : null}
          {visible.length > 0 ? (
            <ul data-reveal-group className="mt-5 grid grid-cols-2 gap-x-4 gap-y-6 desk:grid-cols-[repeat(auto-fill,minmax(var(--grid-card-min),1fr))] desk:gap-x-4 desk:gap-y-8">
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
        </section>
      )}
    </>
  );
}

function EmptyState({ saved, onReset }: { saved: boolean; onReset: () => void }) {
  const t = useMessages().recipes;
  return (
    <div className="mt-10 flex flex-col items-center gap-3 rounded-r2 border border-dashed border-line px-6 py-12 text-center">
      {saved ? (
        <>
          <HeartIcon className="size-8 text-mute" />
          <p className="text-base font-semibold text-ink">{t.noSavedTitle}</p>
          <p className="max-w-xs text-sm text-mute">
            {t.noSavedBody}
          </p>
        </>
      ) : (
        <>
          <SearchIcon className="size-8 text-mute" />
          <p className="text-base font-semibold text-ink">{t.noMatchTitle}</p>
          <p className="max-w-xs text-sm text-mute">{t.noMatchBody}</p>
        </>
      )}
      <button
        type="button"
        onClick={onReset}
        className="inline-flex min-h-11 items-center px-2 text-base font-semibold text-leaf hover:underline"
      >
        {t.showAll}
      </button>
    </div>
  );
}
