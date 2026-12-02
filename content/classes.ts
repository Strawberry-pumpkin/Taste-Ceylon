// Typed live-class data (later from the API).
// TODO(product): sample classes, cooks, ratings, lengths, prices and session times from the
// design. Replace with real data before launch.

import type { SpokenLanguageCode } from "./languages";

/** A line of a cook's shopping list, already formatted. */
export type ClassIngredient = { amount: string; item: string };

/** The mock cook account (lib/services/mock/auth.ts). */
const MOCK_COOK_ID = "20000000-0000-0000-0000-000000000004";

export type LiveClass = {
  id: string;
  title: string;
  cook: { name: string; city: string };
  /** User id of the cook who may host this class. */
  cookUserId: string;
  /** TODO(product): confirm each cook's teaching language. */
  spokenLanguage: SpokenLanguageCode;
  ingredients?: readonly ClassIngredient[];
  /** Photo under /public. */
  image: string;
  imageAlt: string;
  /** Average rating out of 5. */
  rating: number;
  durationMinutes: number;
  /** Class price in whole USD, before the service fee. */
  priceUsd: number;
  /** Next session start, ISO 8601 with offset. */
  nextSession: string;
  /** Recipe slugs this class teaches (shown on each recipe's Classes tab). */
  dishSlugs: readonly string[];
};

export const CLASSES: readonly LiveClass[] = [
  {
    id: "kottu-night",
    title: "Kottu night: street-style chop",
    cook: { name: "Rizwan Hameed", city: "Colombo" },
    cookUserId: "u_cook_rizwan",
    spokenLanguage: "si",
    image: "/kottu.jpg",
    imageAlt: "Kottu roti with vegetables on a white plate",
    rating: 4.8,
    durationMinutes: 75,
    priceUsd: 24,
    nextSession: "2026-12-03T18:00:00+05:30",
    dishSlugs: ["kottu"],
  },
  {
    id: "kiribath-festival-sweets",
    title: "Kiribath & festival sweets",
    cook: { name: "Kanthi Wijesekara", city: "Kandy" },
    cookUserId: "u_cook_kanthi",
    spokenLanguage: "si",
    image: "/milkRice.jpg",
    imageAlt: "Diamond-cut milk rice with lunu miris",
    rating: 5.0,
    durationMinutes: 120,
    priceUsd: 32,
    nextSession: "2026-12-05T10:30:00+05:30",
    dishSlugs: ["kiribath", "watalappan"],
  },
  {
    id: "hoppers-from-scratch",
    title: "Hoppers from scratch",
    cook: { name: "Tharshan Sivakumar", city: "Jaffna" },
    cookUserId: "u_cook_tharshan",
    spokenLanguage: "ta",
    image: "/hoppers.jpg",
    imageAlt: "Egg hoppers with sambol",
    rating: 4.9,
    durationMinutes: 120,
    priceUsd: 30,
    nextSession: "2026-12-06T08:00:00+05:30",
    dishSlugs: ["egg-hoppers", "string-hoppers"],
  },
  {
    // TODO(product): title and session time are placeholders; cook, city, rating, length and
    // price come from the Recipe screen design.
    id: "galle-rice-and-curry",
    title: "A Galle rice & curry lunch",
    cook: { name: "Nirmala Perera", city: "Galle" },
    cookUserId: MOCK_COOK_ID,
    spokenLanguage: "si",
    image: "/rice.jpg",
    imageAlt: "A plate of rice with several curries and sambol",
    rating: 4.9,
    durationMinutes: 150,
    priceUsd: 35,
    nextSession: "2026-12-07T11:00:00+05:30",
    dishSlugs: ["rice-and-curry", "parippu", "pol-sambol"],
  },
  // The class shown on the live screens in the design. Its cook is the mock cook account.
  // Kept last so the Home page's first three classes stay as they were.
  {
    id: "sour-fish-curry",
    title: "Southern sour fish curry",
    cook: { name: "Nirmala Perera", city: "Galle" },
    cookUserId: MOCK_COOK_ID,
    spokenLanguage: "si",
    dishSlugs: ["ambul-thiyal"],
    image: "/fishambul.jpg",
    imageAlt: "Dark, dry chunks of sour tuna curry in a clay pot",
    rating: 4.9,
    durationMinutes: 90,
    priceUsd: 28,
    nextSession: "2026-12-01T16:00:00+05:30",
    // TODO(product): this list comes from the screen guide and differs from the ambul thiyal
    // recipe (pepper, garlic, ginger). Confirm which is right.
    ingredients: [
      { amount: "500 g", item: "tuna, in cubes" },
      { amount: "4 pieces", item: "goraka (garcinia)" },
      { amount: "1 tbsp", item: "black pepper" },
      { amount: "1 tsp", item: "chilli powder" },
      { amount: "½ tsp", item: "turmeric" },
      { amount: "6 cloves", item: "garlic" },
      { amount: "1 inch", item: "ginger" },
      { amount: "1 sprig", item: "curry leaves" },
      { amount: "1", item: "cinnamon stick" },
    ],
  },
];

/** Classes that teach a recipe, soonest first. TODO: query the API. */
export function getClassesForRecipe(slug: string): readonly LiveClass[] {
  return CLASSES.filter((c) => c.dishSlugs.includes(slug)).sort(
    (a, b) => Date.parse(a.nextSession) - Date.parse(b.nextSession),
  );
}

export function getClass(id: string): LiveClass | undefined {
  return CLASSES.find((c) => c.id === id);
}

/** Home "Live classes this week". TODO: query the API for sessions in the coming 7 days. */
export function getThisWeeksClasses(limit = 3): readonly LiveClass[] {
  return CLASSES.slice(0, limit);
}
