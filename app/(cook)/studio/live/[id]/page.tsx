import { PageShell } from "@/components/layout/PageShell";

export default async function HostLiveClassPage(props: PageProps<"/studio/live/[id]">) {
  const { id } = await props.params;

  return <PageShell title="Host live class">{id}</PageShell>;
}
