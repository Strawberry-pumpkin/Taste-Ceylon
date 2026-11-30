import { PageShell } from "@/components/layout/PageShell";

export default async function ClassPage(props: PageProps<"/classes/[id]">) {
  const { id } = await props.params;

  return <PageShell title="Class">{id}</PageShell>;
}
