"use client";

import type { SpiceLevel } from "@/content/recipes";
import { useMessages } from "@/lib/i18n/client";

/** Three 6 px dots (cinnamon = filled, line = empty) + the level as a word. */
export function SpiceMeter({ level }: { level: SpiceLevel }) {
  const labels = useMessages().spice.levels;
  return (
    <span className="inline-flex items-center gap-2">
      <span aria-hidden="true" className="flex gap-1">
        {[1, 2, 3].map((dot) => (
          <span
            key={dot}
            className={`size-(--spice-dot) rounded-full ${dot <= level ? "bg-cinnamon" : "bg-line"}`}
          />
        ))}
      </span>
      <span>{labels[level]}</span>
    </span>
  );
}
