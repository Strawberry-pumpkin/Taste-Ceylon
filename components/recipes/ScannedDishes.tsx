"use client";

import Image from "next/image";
import Link from "next/link";
import { CameraIcon, CloseIcon } from "@/components/layout/icons";
import { getRecipeForDish } from "@/content/recipes";
import { formatTimeAgo } from "@/lib/format";
import { useLang, useMessages } from "@/lib/i18n/client";
import { fill, plural } from "@/lib/i18n/format";
import type { ScanRecord } from "@/lib/services/scan-history";

/** Newest scans shown in the preview row on "All". */
const PREVIEW = 5;

type ScannedDishesProps = {
  /** null while loading. Already filtered by search in "all" mode. */
  records: readonly ScanRecord[] | null;
  /** Total scans (before search), for the subtitle. */
  total: number;
  /** When `records` was loaded, for "2 days ago" labels. */
  now: number;
  /**
   * "preview": newest 5 in a side-scrolling row (phones) with "See all" (the "All" chip).
   * "all": every scan, wrapped (the "Scanned" chip).
   */
  mode: "preview" | "all";
  onSeeAll?: () => void;
  /** Adds a remove button to every card (the caller offers Undo before deleting). */
  onRemove?: (id: string) => void;
  /** "all" mode with a search that matched nothing. */
  query?: string;
};

/** Recipes > "Scanned dishes": the person's own scan photos, newest first, then a "Scan a dish" tile. */
export function ScannedDishes({
  records,
  total,
  now,
  mode,
  onSeeAll,
  onRemove,
  query,
}: ScannedDishesProps) {
  const t = useMessages().recipes;
  const lang = useLang();
  const all = mode === "all";
  const visible = all ? (records ?? []) : (records ?? []).slice(0, PREVIEW);
  const wrap = all && visible.length > 0;
  const item = wrap ? "min-w-0" : "w-(--scan-card-w) shrink-0 snap-start";

  return (
    <section aria-labelledby="scanned-title" className="mt-6 desk:mt-8">
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <h2 id="scanned-title" className="flex items-center gap-2 text-h2 text-ink">
            <CameraIcon className="size-6 shrink-0 text-leaf" />
            {t.scannedTitle}
          </h2>
          <p className="mt-0.5 text-sm text-mute">
            {records === null ? (
              <span className="invisible">{t.loading}</span>
            ) : total === 0 ? (
              t.scannedEmpty
            ) : (
              <>
                {t.scannedKept} <span aria-hidden="true">·</span>
                <span className="sr-only">:</span>{" "}
                <span aria-hidden="true" className="tabular-nums">{total}</span>
                <span className="sr-only">{plural(lang, total, t.scanCount)}</span>
              </>
            )}
          </p>
        </div>
        {!all && total > 0 && onSeeAll ? (
          <button
            type="button"
            onClick={onSeeAll}
            className="inline-flex min-h-11 shrink-0 items-center text-base font-semibold text-leaf hover:underline"
          >
            {t.seeAll}<span className="sr-only"> {t.seeAllScanned}</span>
          </button>
        ) : null}
      </div>

      {all && query && records !== null && records.length === 0 && total > 0 ? (
        <p className="mt-3 text-sm text-mute">{fill(t.scannedNoMatch, { query })}</p>
      ) : null}

      <ul
        data-reveal-group
        className={
          wrap
            ? "mt-3 grid grid-cols-2 gap-3 desk:grid-cols-[repeat(auto-fill,var(--scan-card-w))] desk:gap-4"
            : "scrollbar-none -mx-gutter mt-3 flex snap-x snap-mandatory scroll-px-gutter gap-3 overflow-x-auto px-gutter pb-1 desk:mx-0 desk:gap-4 desk:overflow-visible desk:px-0"
        }
      >
        {visible.map((record) => (
          <li key={record.id} className={item}>
            <ScanCard
              record={record}
              now={now}
              onRemove={onRemove ? () => onRemove(record.id) : undefined}
            />
          </li>
        ))}
        <li className={item}>
          <Link
            href="/scan"
            className="flex h-full min-h-56 flex-col items-center justify-center gap-3 rounded-r2 border border-dashed border-line px-4 text-center text-base font-semibold text-leaf transition-colors hover:border-mute hover:bg-card"
          >
            <CameraIcon className="size-7" />
            {t.scanADish}
          </Link>
        </li>
      </ul>
    </section>
  );
}

function ScanCard({
  record,
  now,
  onRemove,
}: {
  record: ScanRecord;
  now: number;
  onRemove?: () => void;
}) {
  const t = useMessages().recipes;
  const lang = useLang();
  const { result } = record;
  const recipe = getRecipeForDish(result.dishId);
  const recipeHref = recipe ? `/recipes/${recipe.slug}` : null;

  const body = (
    <>
      <div className="relative aspect-square bg-chip">
        {/* The person's own photo (a data URL now, a storage URL later): not optimised. */}
        <Image
          src={record.photoUrl}
          alt={fill(t.yourPhotoOf, { name: result.name })}
          fill
          unoptimized
          className="object-cover"
        />
      </div>
      <div className="px-3 py-2.5">
        <p className="truncate text-base font-semibold text-ink">{result.name}</p>
        <p className="truncate text-sm text-mute">
          <time dateTime={record.scannedAt}>{formatTimeAgo(record.scannedAt, now, lang)}</time>
        </p>
      </div>
    </>
  );

  const card = "block h-full overflow-hidden rounded-r2 border border-line bg-card shadow-card";

  return (
    <div className="group relative h-full">
      {recipeHref ? (
        <Link href={recipeHref} className={`${card} transition-colors hover:border-mute`}>
          {body}
        </Link>
      ) : (
        // Not one of our recipes yet: show it, but there is nothing to open.
        <div className={card}>{body}</div>
      )}
      {onRemove ? (
        // Like the heart on recipe cards: always shown on phones; on desk it appears on card
        // hover or keyboard focus.
        <button
          type="button"
          onClick={onRemove}
          aria-label={fill(t.removeScan, { name: result.name })}
          title={t.remove}
          className="absolute top-2 end-2 grid size-11 place-items-center rounded-full bg-card text-ink shadow-card transition-[opacity,transform] duration-200 ease-standard active:scale-90 desk:opacity-0 desk:group-focus-within:opacity-100 desk:group-hover:opacity-100"
        >
          <CloseIcon className="size-5" />
        </button>
      ) : null}
    </div>
  );
}
