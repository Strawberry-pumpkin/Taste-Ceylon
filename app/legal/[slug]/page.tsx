import { Suspense } from "react";
import { PageShell } from "@/components/layout/PageShell";

type Params = PageProps<"/legal/[slug]">["params"];

export default function PoliciesPage(props: PageProps<"/legal/[slug]">) {
  return (
    <PageShell title="Policies">
      <Suspense fallback={null}>
        <PoliciesDetail params={props.params} />
      </Suspense>
    </PageShell>
  );
}

async function PoliciesDetail({ params }: { params: Params }) {
  const { slug } = await params;
  return <>{slug}</>;
}
