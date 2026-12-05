import { Suspense } from "react";
import { PageShell } from "@/components/layout/PageShell";
import { getMessages } from "@/lib/i18n/server";

type Params = PageProps<"/[lang]/classes/[id]">["params"];

export default async function ClassPage(props: PageProps<"/[lang]/classes/[id]">) {
  return (
    <PageShell title={(await getMessages()).pages.class}>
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
