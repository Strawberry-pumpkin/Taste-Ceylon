import Link from "next/link";
import { POLICY_SLUGS, type PolicySlug } from "@/content/policies";
import { getMessages } from "@/lib/i18n/server";

/** Policy switcher: side-scrolling chips on phones, a sticky sidebar on desktop. */
export async function PolicyNav({ current }: { current: PolicySlug }) {
  const t = (await getMessages()).legal;
  return (
    <nav aria-label={t.nav} className="-mx-gutter min-w-0 desk:sticky desk:top-28 desk:mx-0">
      <ul className="flex snap-x snap-mandatory scroll-px-gutter gap-2 overflow-x-auto px-gutter scrollbar-none desk:snap-none desk:flex-col desk:gap-0.5 desk:overflow-visible desk:px-0">
        {POLICY_SLUGS.map((slug) => {
          const active = slug === current;
          return (
            <li key={slug} className="shrink-0 snap-start">
              <Link
                href={`/legal/${slug}`}
                aria-current={active ? "page" : undefined}
                className={`inline-flex h-9.5 items-center whitespace-nowrap rounded-full border px-3.5 text-sm font-semibold transition-colors duration-150 desk:flex desk:h-10 desk:w-full desk:rounded-r1 desk:border-transparent ${
                  active
                    ? "border-ink bg-ink text-on-dark desk:bg-chip desk:text-ink"
                    : "border-line text-ink desk:text-mute desk:hover:text-ink"
                }`}
              >
                {t.policies[slug].navLabel}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
