import type { Metadata } from "next";
import { RecipeBrowser } from "@/components/recipes/RecipeBrowser";
import { RECIPES } from "@/content/recipes";

export const metadata: Metadata = {
  title: "Recipes",
  description: "Sri Lankan recipes: rice & curry, hoppers, sambols, street food and sweets.",
};

export default function RecipesPage() {
  return (
    <main className="mx-auto w-full max-w-content min-w-0 flex-1 px-gutter py-6 desk:pb-12">
      <RecipeBrowser recipes={RECIPES} />
    </main>
  );
}
