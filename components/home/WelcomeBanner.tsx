import Link from "next/link";
import { CheckIcon } from "@/components/layout/icons";
import { fill } from "@/lib/i18n/format";
import { getMessages } from "@/lib/i18n/server";

export async function WelcomeBanner({
  searchParams,
}: {
  searchParams: PageProps<"/[lang]">["searchParams"];
}) {
  const params = await searchParams;
  const welcomeName = typeof params.welcome === "string" ? params.welcome.trim() : "";
  if (!welcomeName) return null;
  const t = (await getMessages()).home;

  return (
    <div className="mx-auto mt-4 w-full max-w-content px-gutter">
      <div
        role="status"
        className="flex flex-wrap items-center justify-between gap-3 rounded-r2 border border-line bg-card px-4 py-3 shadow-card"
      >
        <div className="flex items-center gap-2.5">
          <span className="inline-flex size-6 items-center justify-center rounded-full bg-leaf-done text-on-dark">
            <CheckIcon className="size-3.5" />
          </span>
          <p className="text-base font-semibold text-ink">
            {fill(t.welcome, { name: welcomeName })}
          </p>
        </div>
        <Link
          href="/profile"
          className="text-sm font-semibold text-leaf underline underline-offset-2 hover:no-underline"
        >
          {t.viewProfile}
        </Link>
      </div>
    </div>
  );
}
