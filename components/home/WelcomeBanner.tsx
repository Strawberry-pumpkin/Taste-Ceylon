import Link from "next/link";
import { CheckIcon } from "@/components/layout/icons";

export async function WelcomeBanner({
  searchParams,
}: {
  searchParams: PageProps<"/">["searchParams"];
}) {
  const params = await searchParams;
  const welcomeName = typeof params.welcome === "string" ? params.welcome.trim() : "";
  if (!welcomeName) return null;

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
            Welcome to Rasa, {welcomeName}
          </p>
        </div>
        <Link
          href="/profile"
          className="text-sm font-semibold text-leaf underline underline-offset-2 hover:no-underline"
        >
          View profile
        </Link>
      </div>
    </div>
  );
}
