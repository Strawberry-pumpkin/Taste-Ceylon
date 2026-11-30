import { Suspense } from "react";
import { PageShell } from "@/components/layout/PageShell";

type Params = PageProps<"/recipes/[slug]">["params"];

export default function RecipePage(props: PageProps<"/recipes/[slug]">) {
  return (
    <PageShell title="Recipe">
      <Suspense fallback={null}>
        <RecipeDetail params={props.params} />
      </Suspense>
    </PageShell>
  );
}

async function RecipeDetail({ params }: { params: Params }) {
  const { slug } = await params;
  return <>{slug}</>;
}
