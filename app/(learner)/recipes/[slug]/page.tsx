import { PageShell } from "@/components/layout/PageShell";

export default async function RecipePage(props: PageProps<"/recipes/[slug]">) {
  const { slug } = await props.params;

  return <PageShell title="Recipe">{slug}</PageShell>;
}
