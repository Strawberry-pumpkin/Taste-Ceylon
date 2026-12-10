import { Suspense } from "react";
import type { Metadata } from "next";
import { RecipeBrowser } from "@/components/recipes/RecipeBrowser";
import { RECIPES } from "@/content/recipes";
import { getMessages } from "@/lib/i18n/server";
import { auth } from "@/lib/services";

export async function generateMetadata(): Promise<Metadata> {
  const t = (await getMessages()).recipes;
  return { title: t.metaTitle, description: t.metaDescription };
}

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default function RecipesPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <main className="mx-auto w-full max-w-content min-w-0 flex-1 px-gutter py-6 desk:pb-12">
      {/* Recipes are public; scanned dishes stream in only for signed-in people. */}
      <Suspense fallback={<RecipeBrowser recipes={RECIPES} signedIn={false} />}>
        <Browser searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Browser({ searchParams }: { searchParams: SearchParams }) {
  const [session, params] = await Promise.all([auth.getSession(), searchParams]);
  // /recipes?view=scanned (the scan result's "Added to Scanned dishes" link) opens that list.
  const showScanned = params.view === "scanned";
  return (
    <RecipeBrowser
      recipes={RECIPES}
      signedIn={!!session}
      initialFilter={showScanned ? "scanned" : undefined}
    />
  );
}
