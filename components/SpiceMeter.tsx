import type { SpiceLevel } from "@/content/recipes";

// TODO(i18n): labels go through the i18n layer once it exists.
const LABELS = ["Mild", "Medium", "Hot", "Very hot"] as const;

/** Three 6 px dots (cinnamon = filled, line = empty) + the level as a word. */
export function SpiceMeter({ level }: { level: SpiceLevel }) {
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
      <span>{LABELS[level]}</span>
    </span>
  );
}
