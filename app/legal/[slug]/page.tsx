import { PageShell } from "@/components/layout/PageShell";

export default async function PoliciesPage(props: PageProps<"/legal/[slug]">) {
  const { slug } = await props.params;

  return <PageShell title="Policies">{slug}</PageShell>;
}
