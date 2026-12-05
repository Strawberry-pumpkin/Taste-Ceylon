import { Suspense } from "react";
import { PageShell } from "@/components/layout/PageShell";

type Params = PageProps<"/[lang]/studio/classes/[id]/edit">["params"];

export default function EditClassPage(props: PageProps<"/[lang]/studio/classes/[id]/edit">) {
  return (
    <PageShell title="Edit class">
      <Suspense fallback={null}>
        <EditClassDetail params={props.params} />
      </Suspense>
    </PageShell>
  );
}

async function EditClassDetail({ params }: { params: Params }) {
  const { id } = await params;
  return <>{id}</>;
}
