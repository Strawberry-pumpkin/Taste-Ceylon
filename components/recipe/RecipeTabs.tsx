"use client";

import { useState, type ReactNode } from "react";
import { IngredientRow } from "@/components/IngredientRow";
import { StepRow } from "@/components/StepRow";
import { Segmented } from "@/components/ui/Segmented";
import { Stepper } from "@/components/ui/Stepper";
import { scaleIngredient, type RecipeDetail } from "@/content/recipe-details";
import { RECIPE_TABS_ID, setRecipeTab, useRecipeTab, type RecipeTab } from "./recipe-tab";

// TODO(i18n): strings go through the i18n layer once it exists.

const ID = "recipe";
const MAX_SERVINGS = 20;

type RecipeTabsProps = {
  detail: RecipeDetail;
  classCount: number;
  /** Rendered on the server: class cards, or the "no classes yet" state. */
  classesPanel: ReactNode;
};

/** Ingredients · Method · Classes. Panels stay mounted so ticks and running timers survive tab switches. */
export function RecipeTabs({ detail, classCount, classesPanel }: RecipeTabsProps) {
  const tab = useRecipeTab();
  const [servings, setServings] = useState(detail.serves);
  const [gathered, setGathered] = useState<ReadonlySet<number>>(new Set());
  const [doneSteps, setDoneSteps] = useState<ReadonlySet<number>>(new Set());

  const toggle =
    (set: (fn: (s: ReadonlySet<number>) => ReadonlySet<number>) => void) => (i: number) =>
      set((prev) => {
        const next = new Set(prev);
        if (!next.delete(i)) next.add(i);
        return next;
      });
  const toggleGathered = toggle(setGathered);
  const toggleStep = toggle(setDoneSteps);

  const options: { value: RecipeTab; label: ReactNode }[] = [
    { value: "ingredients", label: "Ingredients" },
    { value: "method", label: "Method" },
    {
      value: "classes",
      label: (
        <>
          Classes
          {classCount > 0 ? (
            <span className="grid h-5 min-w-5 place-items-center rounded-full bg-leaf px-1.5 text-cap leading-none font-bold text-on-dark tabular-nums">
              {classCount}
              <span className="sr-only"> {classCount === 1 ? "class" : "classes"}</span>
            </span>
          ) : null}
        </>
      ),
    },
  ];

  const panel = (value: RecipeTab) => ({
    role: "tabpanel" as const,
    id: `${ID}-panel-${value}`,
    "aria-labelledby": `${ID}-tab-${value}`,
    hidden: tab !== value,
    className: "mt-4",
  });

  return (
    <div id={RECIPE_TABS_ID} className="scroll-mt-4 desk:scroll-mt-28">
      <Segmented
        label="Recipe"
        idPrefix={ID}
        options={options}
        value={tab}
        onChange={setRecipeTab}
      />

      <div {...panel("ingredients")}>
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-base font-semibold text-ink">Servings</p>
            <p aria-live="polite" className="text-sm text-mute tabular-nums">
              {gathered.size} of {detail.ingredients.length} gathered
            </p>
          </div>
          <Stepper
            label="servings"
            value={servings}
            onChange={setServings}
            min={1}
            max={MAX_SERVINGS}
          />
        </div>
        <ul className="mt-3 divide-y divide-line overflow-hidden rounded-r2 border border-line bg-card shadow-card">
          {detail.ingredients.map((ing, i) => {
            const { amount, item } = scaleIngredient(ing, detail.serves, servings);
            return (
              <li key={ing.item}>
                <IngredientRow
                  amount={amount}
                  item={item}
                  checked={gathered.has(i)}
                  onToggle={() => toggleGathered(i)}
                />
              </li>
            );
          })}
        </ul>
      </div>

      <div {...panel("method")}>
        <ol className="divide-y divide-line overflow-hidden rounded-r2 border border-line bg-card shadow-card">
          {detail.steps.map((step, i) => (
            <li key={i}>
              <StepRow
                number={i + 1}
                text={step.text}
                timerMinutes={step.timerMinutes}
                done={doneSteps.has(i)}
                onToggle={() => toggleStep(i)}
              />
            </li>
          ))}
        </ol>
      </div>

      <div {...panel("classes")}>{classesPanel}</div>
    </div>
  );
}
