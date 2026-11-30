import { PageShell } from "@/components/layout/PageShell";

export default async function EditClassPage(props: PageProps<"/studio/classes/[id]/edit">) {
  const { id } = await props.params;

  return <PageShell title="Edit class">{id}</PageShell>;
}
