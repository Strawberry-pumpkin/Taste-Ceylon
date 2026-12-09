import Link from "next/link";
import { PageShell } from "@/components/layout/PageShell";
import { getMessages } from "@/lib/i18n/server";

export default async function NotFound() {
  const t = (await getMessages()).notFound;
  return (
    <PageShell title={t.title}>
      <Link href="/" className="font-semibold text-leaf underline">
        {t.goHome}
      </Link>
    </PageShell>
  );
}
