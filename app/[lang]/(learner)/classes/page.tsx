import { PageShell } from "@/components/layout/PageShell";
import { getMessages } from "@/lib/i18n/server";

export default async function LiveClassesPage() {
  return <PageShell title={(await getMessages()).pages.liveClasses} />;
}
