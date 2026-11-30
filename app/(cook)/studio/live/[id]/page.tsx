import { Suspense } from "react";
import { PageShell } from "@/components/layout/PageShell";

type Params = PageProps<"/studio/live/[id]">["params"];

export default function HostLiveClassPage(props: PageProps<"/studio/live/[id]">) {
  return (
    <PageShell title="Host live class">
      <Suspense fallback={null}>
        <HostLiveClassDetail params={props.params} />
      </Suspense>
    </PageShell>
  );
}

async function HostLiveClassDetail({ params }: { params: Params }) {
  const { id } = await params;
  return <>{id}</>;
}
