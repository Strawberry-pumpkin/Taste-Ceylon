import { Suspense } from "react";
import { PageShell } from "@/components/layout/PageShell";

type Params = PageProps<"/live/[id]">["params"];

export default function LiveClassPage(props: PageProps<"/live/[id]">) {
  return (
    <PageShell title="Live class">
      <Suspense fallback={null}>
        <LiveClassDetail params={props.params} />
      </Suspense>
    </PageShell>
  );
}

async function LiveClassDetail({ params }: { params: Params }) {
  const { id } = await params;
  return <>{id}</>;
}
