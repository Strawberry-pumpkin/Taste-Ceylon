import { RECIPES } from "@/content/recipes";
import type { DishMatch, DishRecognition } from "./dish-recognizer";

/** Shared by every DishRecognizer (Gemini, Ollama) so they all answer the same question. */

export const MAX_ALTERNATIVES = 3;

export const UNKNOWN = "unknown";

/**
 * The model names any dish it sees. Our recipes are listed only so that, when the photo is one
 * of them, it answers with the recipe's slug and the result can link to the recipe.
 */
const RECIPE_HINTS = RECIPES.map((r) => `${r.slug} (${r.name})`).join(", ");

export const DISH_PROMPT = `You identify dishes from photos for a Sri Lankan cooking app.
isFood: true only if the photo shows food or a dish. Set it to false for anything else: people, animals, objects, places, screenshots, text, or a blank or unreadable photo.
If isFood is false, set dishId to "${UNKNOWN}", name to an empty string, confidence to 0, and leave every list empty. Never describe or identify people.
If isFood is true, name the dish you see. It is most likely Sri Lankan, but it can be any dish from any cuisine.
Be as specific as the photo allows, including regional versions (for example "egg hoppers" rather than "hoppers", "chicken kottu" rather than "kottu").
dishId: a short lowercase English id with words joined by hyphens, for example "chicken-kottu".
If the dish is one of our recipes, use that recipe's id exactly: ${RECIPE_HINTS}.
If it is food but you can't tell which dish, set dishId to "${UNKNOWN}". Do not guess a dish when there isn't one.
name: the dish's common English name.
sinhalaName: its name in Sinhala script if it is a Sri Lankan dish or has a common Sinhala name, otherwise an empty string.
confidence: 0 to 1, how sure you are.
ingredients: the main ingredients you would expect, short lowercase names.
allergens: common allergens likely present (for example gluten, egg, milk, fish, shellfish, peanuts, tree nuts, soy, sesame, mustard). Use an empty list if none.
alternatives: up to ${MAX_ALTERNATIVES} other dishes it could plausibly be, most likely first, with ids following the same rules.
Answer with JSON only.`;

const MATCH_SCHEMA = {
  type: "object",
  properties: {
    dishId: { type: "string" },
    name: { type: "string" },
    confidence: { type: "number", minimum: 0, maximum: 1 },
  },
  required: ["dishId", "name", "confidence"],
};

/** JSON Schema for the model's answer: the shape of DishRecognition. */
export const DISH_SCHEMA = {
  type: "object",
  properties: {
    // First, so the model decides "is this food?" before naming anything.
    isFood: { type: "boolean" },
    ...MATCH_SCHEMA.properties,
    sinhalaName: { type: "string" },
    ingredients: { type: "array", items: { type: "string" } },
    allergens: { type: "array", items: { type: "string" } },
    alternatives: { type: "array", items: MATCH_SCHEMA, maxItems: MAX_ALTERNATIVES },
  },
  required: [
    "isFood",
    ...MATCH_SCHEMA.required,
    "sinhalaName",
    "ingredients",
    "allergens",
    "alternatives",
  ],
};

/**
 * Turn the model's JSON text into a result the UI can trust: null when the photo isn't food or
 * the dish is "unknown", ids made URL-safe, confidences kept in 0..1, missing lists empty, at
 * most MAX_ALTERNATIVES alternatives.
 */
export function parseDishAnswer(text: string): DishRecognition | null {
  const raw = JSON.parse(text) as Partial<DishRecognition> & { isFood?: boolean };
  if (raw.isFood === false) return null;
  const dishId = toDishId(raw.dishId, raw.name);
  if (!dishId) return null;

  const seen = new Set([dishId]);
  const alternatives: DishMatch[] = [];
  for (const alt of raw.alternatives ?? []) {
    const id = toDishId(alt.dishId, alt.name);
    if (!id || seen.has(id)) continue;
    seen.add(id);
    alternatives.push({ dishId: id, name: alt.name || id, confidence: clamp(alt.confidence) });
    if (alternatives.length === MAX_ALTERNATIVES) break;
  }

  return {
    dishId,
    name: raw.name || dishId,
    sinhalaName: raw.sinhalaName ?? "",
    confidence: clamp(raw.confidence),
    ingredients: raw.ingredients ?? [],
    allergens: raw.allergens ?? [],
    alternatives,
  };
}

/**
 * The model writes the id, so normalise it: "Chicken Kottu!" -> "chicken-kottu". Falls back to
 * the name when the id is empty. Returns null for "unknown" or when nothing usable is left.
 */
function toDishId(id: string | undefined, name: string | undefined): string | null {
  const slug = (value: string | undefined) =>
    (value ?? "")
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[̀-ͯ]/g, "") // strip accents
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60);

  const result = slug(id) || slug(name);
  return result && result !== UNKNOWN ? result : null;
}

function clamp(value: number | undefined) {
  return typeof value === "number" && Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0;
}
