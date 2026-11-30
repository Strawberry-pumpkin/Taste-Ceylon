import { Suspense } from "react";
import { PageShell } from "@/components/layout/PageShell";

type Params = PageProps<"/classes/[id]">["params"];

export default function ClassPage(props: PageProps<"/classes/[id]">) {
  return (
    <PageShell title="Class">
      <Suspense fallback={null}>
        <ClassDetail params={props.params} />
      </Suspense>
    </PageShell>
  );
}

async function ClassDetail({ params }: { params: Params }) {
  const { id } = await params;
  return <>{id}</>;
}
