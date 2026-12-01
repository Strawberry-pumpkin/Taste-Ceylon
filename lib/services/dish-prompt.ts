import type { DishRecognition } from "./dish-recognizer";

/** Shared by every DishRecognizer (Gemini, Ollama) so they all answer the same question. */

export const MAX_ALTERNATIVES = 3;

// TODO: build this from the recipe data once content/ exists, so every dishId links to a recipe.
export const KNOWN_DISHES = [
  "rice-and-curry",
  "kottu",
  "hoppers",
  "string-hoppers",
  "dhal-curry",
  "milk-rice",
  "pol-sambol",
  "fish-ambul-thiyal",
  "watalappan",
] as const;

export const UNKNOWN = "unknown";

export const DISH_PROMPT = `You identify Sri Lankan dishes from photos for a cooking app.
Pick dishId from this list only: ${KNOWN_DISHES.join(", ")}.
If the photo is not food, or not one of these dishes, set dishId to "${UNKNOWN}".
name: the dish's common English name. sinhalaName: its name in Sinhala script.
confidence: 0 to 1, how sure you are.
ingredients: the main ingredients you would expect, short lowercase names.
allergens: common allergens likely present (for example gluten, egg, milk, fish, shellfish, peanuts, tree nuts, soy, sesame, mustard). Use an empty list if none.
alternatives: up to ${MAX_ALTERNATIVES} other dishes from the list it could be, most likely first.
Answer with JSON only.`;

const MATCH_SCHEMA = {
  type: "object",
  properties: {
    dishId: { type: "string", enum: [...KNOWN_DISHES, UNKNOWN] },
    name: { type: "string" },
    confidence: { type: "number", minimum: 0, maximum: 1 },
  },
  required: ["dishId", "name", "confidence"],
};

/** JSON Schema for the model's answer: the shape of DishRecognition. */
export const DISH_SCHEMA = {
  type: "object",
  properties: {
    ...MATCH_SCHEMA.properties,
    sinhalaName: { type: "string" },
    ingredients: { type: "array", items: { type: "string" } },
    allergens: { type: "array", items: { type: "string" } },
    alternatives: { type: "array", items: MATCH_SCHEMA, maxItems: MAX_ALTERNATIVES },
  },
  required: [...MATCH_SCHEMA.required, "sinhalaName", "ingredients", "allergens", "alternatives"],
};

/**
 * Turn the model's JSON text into a result the UI can trust: null for "unknown",
 * confidences kept in 0..1, missing lists empty, at most MAX_ALTERNATIVES alternatives.
 */
export function parseDishAnswer(text: string): DishRecognition | null {
  const raw = JSON.parse(text) as Partial<DishRecognition>;
  if (!raw.dishId || raw.dishId === UNKNOWN) return null;

  return {
    dishId: raw.dishId,
    name: raw.name ?? raw.dishId,
    sinhalaName: raw.sinhalaName ?? "",
    confidence: clamp(raw.confidence),
    ingredients: raw.ingredients ?? [],
    allergens: raw.allergens ?? [],
    alternatives: (raw.alternatives ?? [])
      .filter((alt) => alt.dishId !== UNKNOWN && alt.dishId !== raw.dishId)
      .slice(0, MAX_ALTERNATIVES)
      .map((alt) => ({ ...alt, confidence: clamp(alt.confidence) })),
  };
}

function clamp(value: number | undefined) {
  return typeof value === "number" && Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0;
}
