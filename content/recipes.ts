// Typed recipe data (later from the API). Only the fields screens use so far.

export type SpiceLevel = 0 | 1 | 2 | 3; // Mild · Medium · Hot · Very hot

export type Recipe = {
  slug: string;
  name: string;
  /** Sinhala name, always shown beside `name` in the Sinhala font. */
  nameSi: string;
  /** Photo under /public. TODO: move to /public/img/<slug>.jpg (CLAUDE.md > Structure). */
  image: string;
  imageAlt: string;
  totalMinutes: number;
  spice: SpiceLevel;
};

export const RECIPES: readonly Recipe[] = [
  {
    slug: "rice-and-curry",
    name: "Rice & curry",
    nameSi: "බත් සහ කරි",
    image: "/rice.jpg",
    imageAlt: "A plate of rice with several curries and sambol",
    totalMinutes: 90,
    spice: 2,
  },
  {
    slug: "kiribath",
    name: "Kiribath",
    nameSi: "කිරිබත්",
    image: "/milkRice.jpg",
    imageAlt: "Diamond-cut squares of milk rice with lunu miris",
    totalMinutes: 35,
    spice: 0,
  },
  {
    slug: "parippu",
    name: "Parippu",
    nameSi: "පරිප්පු",
    image: "/dhal.jpg",
    imageAlt: "A clay bowl of yellow dhal curry with curry leaves",
    totalMinutes: 30,
    spice: 1,
  },
  {
    slug: "egg-hoppers",
    name: "Egg hoppers",
    nameSi: "බිත්තර ආප්ප",
    image: "/hoppers.jpg",
    imageAlt: "Bowl-shaped hoppers with an egg cooked in the centre",
    totalMinutes: 25,
    spice: 0,
  },
  {
    slug: "kottu",
    name: "Kottu",
    nameSi: "කොත්තු",
    image: "/kottu.jpg",
    imageAlt: "Chopped roti stir-fried with vegetables, egg and spices",
    // TODO(product): confirm Kottu's time and spice level (not in the design).
    totalMinutes: 40,
    spice: 2,
  },
];

/** Home "Popular dishes". TODO: replace with a popularity ranking from the API. */
export function getPopularRecipes(): readonly Recipe[] {
  return RECIPES;
}
