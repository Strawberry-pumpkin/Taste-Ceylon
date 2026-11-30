import Image from "next/image";
import Link from "next/link";
import { ClockIcon } from "@/components/layout/icons";
import { SpiceMeter } from "@/components/SpiceMeter";
import type { Recipe } from "@/content/recipes";
import { formatDuration } from "@/lib/format";

type DishCardProps = {
  recipe: Recipe;
  /** `sizes` for the photo; defaults to the phone row / desktop grid widths. */
  sizes?: string;
};

/** No border: square photo (r2) with name, Sinhala name and meta below. */
export function DishCard({ recipe, sizes = "(min-width: 900px) 240px, 200px" }: DishCardProps) {
  return (
    <Link href={`/recipes/${recipe.slug}`} className="group block min-w-0 rounded-r2">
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
      <p lang="si" className="truncate font-si text-sm text-mute">
        {recipe.nameSi}
      </p>
      <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-cap text-mute">
        <span className="inline-flex items-center gap-1.5 tabular-nums">
          <ClockIcon className="size-4" />
          <span className="sr-only">Time: </span>
          {formatDuration(recipe.totalMinutes)}
        </span>
        <span>
          <span className="sr-only">Spice: </span>
          <SpiceMeter level={recipe.spice} />
        </span>
      </p>
    </Link>
  );
}
