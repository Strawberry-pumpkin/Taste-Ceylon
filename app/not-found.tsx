import Link from "next/link";
import { PageShell } from "@/components/layout/PageShell";

export default function NotFound() {
  return (
    <PageShell title="Page not found">
      <Link href="/" className="font-semibold text-leaf underline">
        Go home
      </Link>
    </PageShell>
  );
}
