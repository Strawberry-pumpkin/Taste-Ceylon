import { Suspense } from "react";
import type { Metadata } from "next";
import { RecipeBrowser } from "@/components/recipes/RecipeBrowser";
import { RECIPES } from "@/content/recipes";
import { auth } from "@/lib/services";

export const metadata: Metadata = {
  title: "Recipes",
  description: "Sri Lankan recipes: rice & curry, hoppers, sambols, street food and sweets.",
};

export default function RecipesPage() {
  return (
    <main className="mx-auto w-full max-w-content min-w-0 flex-1 px-gutter py-6 desk:pb-12">
      {/* Recipes are public; scanned dishes stream in only for signed-in people. */}
      <Suspense fallback={<RecipeBrowser recipes={RECIPES} signedIn={false} />}>
        <Browser />
      </Suspense>
    </main>
  );
}

async function Browser() {
  const session = await auth.getSession();
  return <RecipeBrowser recipes={RECIPES} signedIn={!!session} />;
}
