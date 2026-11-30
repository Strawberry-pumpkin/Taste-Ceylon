import { PageShell } from "@/components/layout/PageShell";

export default async function LiveClassPage(props: PageProps<"/live/[id]">) {
  const { id } = await props.params;

  return <PageShell title="Live class">{id}</PageShell>;
}
