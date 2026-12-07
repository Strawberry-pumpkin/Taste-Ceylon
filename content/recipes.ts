// Typed recipe data (later from the API). Only the fields screens use so far.

export type SpiceLevel = 0 | 1 | 2 | 3; // Mild · Medium · Hot · Very hot

/** Recipes screen filter chips, in display order ("All" and "Saved" are added by the screen). */
export const RECIPE_CATEGORIES = [
  { id: "rice", label: "Rice" },
  { id: "curries", label: "Curries" },
  { id: "hoppers", label: "Hoppers" },
  { id: "street-food", label: "Street food" },
  { id: "sambols", label: "Sambols" },
  { id: "sweets", label: "Sweets" },
] as const;

export type RecipeCategory = (typeof RECIPE_CATEGORIES)[number]["id"];

export type Recipe = {
  slug: string;
  name: string;
  /** Sinhala name, shown in the Sinhala font. */
  nameSi: string;
  /** Short English line under the name on the Recipes grid, e.g. "Milk rice". */
  subtitle: string;
  categories: readonly RecipeCategory[];
  /** Main ingredients, lower case. Used by Recipes search ("Search dishes or ingredients"). */
  keyIngredients: readonly string[];
  /** Photo under /public. TODO: move to /public/img/<slug>.jpg (CLAUDE.md > Structure). */
  image: string;
  imageAlt: string;
  totalMinutes: number;
  spice: SpiceLevel;
};

// TODO(product): confirm keyIngredients for every dish; they are a first pass for search only.
export const RECIPES: readonly Recipe[] = [
  {
    slug: "rice-and-curry",
    name: "Rice & curry",
    nameSi: "බත් සහ කරි",
    subtitle: "The everyday lunch",
    categories: ["rice", "curries"],
    keyIngredients: ["rice", "dhal", "coconut", "curry leaves", "chilli"],
    image: "/rice.jpg",
    imageAlt: "A plate of rice with several curries and sambol",
    totalMinutes: 90,
    spice: 2,
  },
  {
    slug: "kiribath",
    name: "Kiribath",
    nameSi: "කිරිබත්",
    subtitle: "Milk rice",
    categories: ["rice"],
    keyIngredients: ["rice", "coconut milk", "salt"],
    image: "/milkRice.jpg",
    imageAlt: "Diamond-cut squares of milk rice with lunu miris",
    totalMinutes: 35,
    spice: 0,
  },
  {
    slug: "parippu",
    name: "Parippu",
    nameSi: "පරිප්පු",
    subtitle: "Dhal curry",
    categories: ["curries"],
    keyIngredients: ["red lentils", "dhal", "coconut milk", "turmeric", "curry leaves"],
    image: "/dhal.jpg",
    imageAlt: "A clay bowl of yellow dhal curry with curry leaves",
    totalMinutes: 30,
    spice: 1,
  },
  {
    slug: "ambul-thiyal",
    name: "Ambul thiyal",
    nameSi: "ඇඹුල් තියල්",
    subtitle: "Sour fish curry",
    categories: ["curries"],
    keyIngredients: ["tuna", "fish", "goraka", "black pepper", "cinnamon"],
    image: "/fishambul.jpg",
    imageAlt: "Dark, dry chunks of sour tuna curry in a clay pot",
    totalMinutes: 45,
    spice: 3,
  },
  {
    slug: "egg-hoppers",
    name: "Egg hoppers",
    nameSi: "බිත්තර ආප්ප",
    subtitle: "Bittara appa",
    categories: ["hoppers"],
    keyIngredients: ["rice flour", "coconut milk", "egg", "yeast"],
    image: "/hoppers.jpg",
    imageAlt: "Bowl-shaped hoppers with an egg cooked in the centre",
    totalMinutes: 25,
    spice: 0,
  },
  {
    slug: "string-hoppers",
    name: "String hoppers",
    nameSi: "ඉඳිආප්ප",
    subtitle: "Idiyappam",
    categories: ["hoppers"],
    keyIngredients: ["rice flour", "water", "salt"],
    image: "/string.jpg",
    imageAlt: "Rounds of steamed rice-flour string hoppers on a woven tray",
    // TODO(product): confirm time and spice level (not in the design).
    totalMinutes: 40,
    spice: 0,
  },
  {
    slug: "kottu",
    name: "Kottu",
    nameSi: "කොත්තු",
    subtitle: "Chopped roti",
    categories: ["street-food"],
    keyIngredients: ["godamba roti", "egg", "leeks", "carrot", "chicken"],
    image: "/kottu.jpg",
    imageAlt: "Chopped roti stir-fried with vegetables, egg and spices",
    // TODO(product): confirm Kottu's time and spice level (not in the design).
    totalMinutes: 40,
    spice: 2,
  },
  {
    slug: "pol-sambol",
    name: "Pol sambol",
    nameSi: "පොල් සම්බෝල",
    subtitle: "Coconut relish",
    categories: ["sambols"],
    keyIngredients: ["coconut", "chilli", "red onion", "lime", "maldive fish"],
    image: "/polSambol.jpg",
    imageAlt: "A bowl of red grated-coconut sambol with a wedge of lime",
    // TODO(product): confirm time and spice level (not in the design).
    totalMinutes: 10,
    spice: 2,
  },
  {
    slug: "watalappan",
    name: "Watalappan",
    nameSi: "වටලප්පන්",
    subtitle: "Jaggery custard",
    categories: ["sweets"],
    keyIngredients: ["jaggery", "coconut milk", "egg", "cardamom", "cashews"],
    image: "/watta.jpg",
    imageAlt: "A bowl of dark jaggery custard topped with cashews",
    // TODO(product): confirm time and spice level (not in the design).
    totalMinutes: 60,
    spice: 0,
  },
];

/**
 * Older scan ids (from when the scanner chose from a fixed list) that differ from recipe slugs.
 * Kept so scans saved before the change still link to their recipe. The scanner now answers
 * with recipe slugs directly (lib/services/dish-prompt.ts).
 */
const SCAN_ID_TO_SLUG: Record<string, string> = {
  "dhal-curry": "parippu",
  "milk-rice": "kiribath",
  "fish-ambul-thiyal": "ambul-thiyal",
};

/** The recipe for a dish the scanner recognised, or undefined when we have no recipe for it. */
export function getRecipeForDish(dishId: string): Recipe | undefined {
  const slug = SCAN_ID_TO_SLUG[dishId] ?? dishId;
  return RECIPES.find((r) => r.slug === slug);
}

/** Home "Popular dishes". TODO: replace with a popularity ranking from the API. */
export function getPopularRecipes(): readonly Recipe[] {
  return RECIPES.filter((r) =>
    ["rice-and-curry", "kiribath", "parippu", "egg-hoppers", "kottu"].includes(r.slug),
  );
}
