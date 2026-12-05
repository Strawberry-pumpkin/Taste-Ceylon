"use client";

import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { ClockIcon } from "@/components/layout/icons";
import { SpiceMeter } from "@/components/SpiceMeter";
import type { Recipe } from "@/content/recipes";
import { formatDuration } from "@/lib/format";
import { useLang, useMessages } from "@/lib/i18n/client";

type DishCardProps = {
  recipe: Recipe;
  /** `sizes` for the photo; defaults to the phone row / desktop grid widths. */
  sizes?: string;
  /** Line under the name: the Sinhala name (Home) or the short English subtitle (Recipes grid). */
  subtitle?: "si" | "en";
  /** Overlay control at the photo's top-right (e.g. SaveButton). Rendered outside the link. */
  action?: ReactNode;
};

/** No border: square photo (r2) with name, subtitle and meta below. */
export function DishCard({
  recipe,
  sizes = "(min-width: 900px) 240px, 200px",
  subtitle = "si",
  action,
}: DishCardProps) {
  const t = useMessages().cards;
  const lang = useLang();
  return (
    <div className="group relative min-w-0">
      <Link href={`/recipes/${recipe.slug}`} className="block rounded-r2">
        <div className="relative aspect-square overflow-hidden rounded-r2 bg-chip">
          <Image
            src={recipe.image}
            alt={recipe.imageAlt}
            fill
            sizes={sizes}
            className="object-cover transition-transform duration-300 ease-standard group-hover:scale-[1.03]"
          />
        </div>
        <h3 className="mt-3 truncate text-base font-semibold text-ink">{recipe.name}</h3>
        {subtitle === "si" ? (
          <p lang="si" className="truncate font-si text-sm text-mute">
            {recipe.nameSi}
          </p>
        ) : (
          <p className="truncate text-sm text-mute">{recipe.subtitle}</p>
        )}
        <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-cap text-mute">
          <span className="inline-flex items-center gap-1.5 tabular-nums">
            <ClockIcon className="size-4" />
            <span className="sr-only">{t.time} </span>
            {formatDuration(recipe.totalMinutes, lang)}
          </span>
          <span>
            <span className="sr-only">{t.spice} </span>
            <SpiceMeter level={recipe.spice} />
          </span>
        </p>
      </Link>
      {action ? <div className="absolute top-2 end-2">{action}</div> : null}
    </div>
  );
}
