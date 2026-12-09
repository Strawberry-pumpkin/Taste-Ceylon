"use client";

import { useRouter } from "next/navigation";
import { ChevronLeftIcon } from "@/components/layout/icons";
import { SaveButton } from "@/components/recipes/SaveButton";
import { useMessages } from "@/lib/i18n/client";
import { useSavedRecipes } from "@/lib/saved-recipes";

/** Back (left) and save (right) over the Recipe photo; clear of the status bar on phones. */
export function RecipeHeroActions({ slug, name }: { slug: string; name: string }) {
  const t = useMessages().common;
  const router = useRouter();
  const { saved, toggle } = useSavedRecipes();

  function goBack() {
    // Return to where the person came from (Recipes with its filters, or Home). Opened
    // directly in a fresh tab, there is nothing to go back to, so go to Recipes.
    if (window.history.length > 1) router.back();
    else router.push("/recipes");
  }

  return (
    <div
      // The recipe photo runs under the status bar (see .status-band in globals.css).
      data-photo-hero
      className="absolute inset-x-0 top-[calc(env(safe-area-inset-top)+--spacing(2))] flex justify-between px-3 desk:top-3">
      <button
        type="button"
        onClick={goBack}
        aria-label={t.back}
        className="grid size-11 place-items-center rounded-full bg-card text-ink shadow-card active:scale-90"
      >
        <ChevronLeftIcon className="size-5 rtl:-scale-x-100" />
      </button>
      <SaveButton
        recipeName={name}
        saved={saved.includes(slug)}
        onToggle={() => toggle(slug)}
        revealOnHover={false}
      />
    </div>
  );
}
