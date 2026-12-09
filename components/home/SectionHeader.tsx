import Link from "next/link";

type SectionHeaderProps = {
  id: string;
  title: string;
  seeAllHref: string;
  /** Visible link text ("See all"). */
  seeAll: string;
  /** Screen-reader context for "See all", e.g. "recipes". */
  seeAllLabel: string;
};

/** Home section title with a "See all" link on the right. */
export function SectionHeader({
  id,
  title,
  seeAllHref,
  seeAll,
  seeAllLabel,
}: SectionHeaderProps) {
  return (
    <div data-reveal className="flex items-baseline justify-between gap-4 px-gutter desk:px-0">
      <h2 id={id} className="text-h2 text-ink">
        {title}
      </h2>
      <Link
        href={seeAllHref}
        className="inline-flex min-h-11 shrink-0 items-center text-base font-semibold text-leaf hover:underline"
      >
        {seeAll}<span className="sr-only"> {seeAllLabel}</span>
      </Link>
    </div>
  );
}
