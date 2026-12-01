// Recipe screen content (later from the API): servings, intro, allergen tags, ingredients
// and method. Rice & curry follows the design; the others are first drafts.
// TODO(product): have a cook review every recipe below (amounts, steps, timers, allergen tags).

export type Unit = "cup" | "tbsp" | "tsp" | "g" | "ml" | "bunch" | "sprig" | "clove" | "piece";

export type Ingredient = {
  /** Amount for the recipe's base `serves`. Omit for "to taste" items (never scaled). */
  amount?: number;
  unit?: Unit;
  /** Lower case, plural where it counts: "red onions". */
  item: string;
  /** Singular for unit-less counts when the scaled amount is 1 or less: "red onion". */
  itemOne?: string;
};

export type Step = {
  text: string;
  /** Shows a "Start N min timer" button. */
  timerMinutes?: number;
};

export type RecipeDetail = {
  /** Base servings; ingredient amounts are for this many. */
  serves: number;
  description: string;
  /** Diet and allergen tags, e.g. "Gluten-free", "Contains fish". Every recipe has some. */
  tags: readonly string[];
  ingredients: readonly Ingredient[];
  steps: readonly Step[];
};

const DETAILS: Record<string, RecipeDetail> = {
  "rice-and-curry": {
    serves: 4,
    description:
      "The island’s daily lunch: rice in the middle, ringed by dhal, a chicken curry, a vegetable curry, a mallung of greens and a sambol.",
    tags: ["Gluten-free", "Contains meat"],
    ingredients: [
      { amount: 2, unit: "cup", item: "red or white rice" },
      { amount: 500, unit: "g", item: "chicken, on the bone" },
      { amount: 2, unit: "tbsp", item: "roasted curry powder" },
      { amount: 1, unit: "cup", item: "red lentils" },
      { amount: 1, unit: "bunch", item: "gotu kola leaves" },
      { amount: 1, unit: "cup", item: "grated coconut" },
      { amount: 2, unit: "cup", item: "coconut milk" },
      { amount: 2, item: "red onions", itemOne: "red onion" },
      { amount: 2, unit: "sprig", item: "curry leaves" },
    ],
    steps: [
      { text: "Rinse the rice and cook it in twice its volume of water.", timerMinutes: 20 },
      {
        text: "Fry onion and curry leaves, add the chicken and roasted curry powder, then simmer in coconut milk.",
        timerMinutes: 35,
      },
      {
        text: "Cook the lentils with turmeric and finish with coconut milk (see Parippu).",
        timerMinutes: 20,
      },
      { text: "Shred the gotu kola finely and toss with coconut, onion, lime and salt." },
      { text: "Mound the rice in the centre of each plate and spoon the curries around it." },
    ],
  },

  kiribath: {
    serves: 4,
    description:
      "Rice cooked soft, then stirred with thick coconut milk and set into diamonds. Made for New Year mornings and every new beginning.",
    tags: ["Gluten-free", "Vegan", "Contains coconut"],
    ingredients: [
      { amount: 2, unit: "cup", item: "white raw rice" },
      { amount: 3, unit: "cup", item: "water" },
      { amount: 1.5, unit: "cup", item: "thick coconut milk" },
      { amount: 1, unit: "tsp", item: "salt" },
    ],
    steps: [
      { text: "Rinse the rice and boil it in the water until very soft.", timerMinutes: 20 },
      {
        text: "Stir in the coconut milk and salt and cook on low, stirring, until thick and creamy.",
        timerMinutes: 10,
      },
      { text: "Spread on a flat plate and smooth the top with a banana leaf or spatula." },
      { text: "Let it set a little, then cut into diamonds. Serve with lunu miris.", timerMinutes: 5 },
    ],
  },

  parippu: {
    serves: 4,
    description:
      "Red lentils simmered soft with turmeric, finished in coconut milk and topped with a sizzling tempering of mustard seeds and curry leaves.",
    tags: ["Gluten-free", "Vegan", "Contains coconut"],
    ingredients: [
      { amount: 1, unit: "cup", item: "red lentils" },
      { amount: 2, unit: "cup", item: "water" },
      { amount: 0.5, unit: "tsp", item: "turmeric" },
      { amount: 1, item: "red onion, sliced", itemOne: "red onion, sliced" },
      { amount: 2, unit: "clove", item: "garlic" },
      { amount: 1, item: "green chillies", itemOne: "green chilli" },
      { amount: 1, unit: "cup", item: "coconut milk" },
      { amount: 0.5, unit: "tsp", item: "mustard seeds" },
      { amount: 1, unit: "sprig", item: "curry leaves" },
      { amount: 1, unit: "tbsp", item: "coconut oil" },
      { item: "salt, to taste" },
    ],
    steps: [
      { text: "Rinse the lentils until the water runs clear." },
      {
        text: "Simmer with the water, turmeric, half the onion, garlic and chilli until soft.",
        timerMinutes: 15,
      },
      { text: "Stir in the coconut milk and salt and simmer gently.", timerMinutes: 5 },
      {
        text: "Fry the mustard seeds, remaining onion and curry leaves in the oil until golden, then pour over the dhal.",
        timerMinutes: 3,
      },
    ],
  },

  "ambul-thiyal": {
    serves: 4,
    description:
      "A dry, sour tuna curry from the south coast, cooked with goraka and black pepper until dark. It keeps for days without a fridge.",
    tags: ["Gluten-free", "Dairy-free", "Contains fish"],
    ingredients: [
      { amount: 500, unit: "g", item: "tuna, in 4 cm cubes" },
      { amount: 4, unit: "piece", item: "goraka" },
      { amount: 2, unit: "tsp", item: "black pepper, crushed" },
      { amount: 1, unit: "tsp", item: "chilli powder" },
      { amount: 0.5, unit: "tsp", item: "turmeric" },
      { amount: 1, unit: "piece", item: "cinnamon stick" },
      { amount: 4, unit: "clove", item: "garlic" },
      { amount: 1, unit: "sprig", item: "curry leaves" },
      { amount: 0.5, unit: "cup", item: "water" },
      { amount: 1, unit: "tsp", item: "salt" },
    ],
    steps: [
      { text: "Soak the goraka in a little hot water, then grind it to a paste.", timerMinutes: 10 },
      { text: "Coat the tuna with the goraka paste, pepper, chilli, turmeric and salt." },
      {
        text: "Layer in a clay pot with the garlic, cinnamon and curry leaves, and add the water.",
      },
      {
        text: "Cover and cook on low until dry and dark. Shake the pot instead of stirring.",
        timerMinutes: 30,
      },
    ],
  },

  "egg-hoppers": {
    serves: 4,
    description:
      "Bowl-shaped pancakes of fermented rice batter, crisp at the edge and soft in the middle, with an egg set in the centre.",
    tags: ["Gluten-free", "Contains egg", "Contains coconut"],
    ingredients: [
      { amount: 2, unit: "cup", item: "rice flour" },
      { amount: 1, unit: "tsp", item: "instant yeast" },
      { amount: 1, unit: "tsp", item: "sugar" },
      { amount: 0.5, unit: "cup", item: "warm water" },
      { amount: 1.5, unit: "cup", item: "coconut milk" },
      { amount: 0.5, unit: "tsp", item: "salt" },
      { amount: 4, item: "eggs", itemOne: "egg" },
      { amount: 1, unit: "tsp", item: "oil, for the pan" },
    ],
    steps: [
      { text: "Mix the yeast and sugar into the warm water and leave until foamy.", timerMinutes: 10 },
      {
        text: "Whisk into the rice flour with half the coconut milk. Cover and leave overnight to ferment.",
      },
      { text: "Stir in the remaining coconut milk and the salt to make a thin batter." },
      {
        text: "Heat an oiled hopper pan, add a ladle of batter and swirl it up the sides. Crack an egg into the centre.",
      },
      { text: "Cover and cook until the edges are crisp and the egg is set.", timerMinutes: 4 },
    ],
  },

  "string-hoppers": {
    serves: 4,
    description:
      "Rice-flour dough pressed into fine nests and steamed. Eaten for breakfast or dinner with kiri hodi and pol sambol.",
    tags: ["Gluten-free", "Vegan"],
    ingredients: [
      { amount: 2, unit: "cup", item: "roasted red rice flour" },
      { amount: 1.5, unit: "cup", item: "boiling water" },
      { amount: 0.5, unit: "tsp", item: "salt" },
      { amount: 1, unit: "tsp", item: "coconut oil" },
    ],
    steps: [
      { text: "Mix the flour and salt, then add the boiling water a little at a time to a soft dough." },
      { text: "Oil the string hopper mats and press the dough onto them in small circles." },
      { text: "Steam until the strands turn glossy.", timerMinutes: 8 },
      { text: "Serve warm with kiri hodi and pol sambol." },
    ],
  },

  kottu: {
    serves: 4,
    description:
      "Godamba roti chopped on a hot griddle with egg, vegetables, chicken and curry gravy. The clatter of the blades is the sound of a Sri Lankan night.",
    tags: ["Contains gluten", "Contains egg", "Contains meat"],
    ingredients: [
      { amount: 4, unit: "piece", item: "godamba roti" },
      { amount: 300, unit: "g", item: "cooked chicken, shredded" },
      { amount: 0.5, unit: "cup", item: "chicken curry gravy" },
      { amount: 2, item: "eggs", itemOne: "egg" },
      { amount: 1, item: "leeks, sliced", itemOne: "leek, sliced" },
      { amount: 1, item: "carrots, in thin strips", itemOne: "carrot, in thin strips" },
      { amount: 1, item: "red onions, sliced", itemOne: "red onion, sliced" },
      { amount: 2, item: "green chillies", itemOne: "green chilli" },
      { amount: 1, unit: "sprig", item: "curry leaves" },
      { amount: 2, unit: "tbsp", item: "oil" },
      { item: "salt, to taste" },
    ],
    steps: [
      { text: "Cut the roti into thin strips." },
      { text: "Fry the onion, chilli and curry leaves in the oil.", timerMinutes: 3 },
      { text: "Add the carrot and leek and stir-fry until just soft.", timerMinutes: 3 },
      { text: "Push to the side, scramble the eggs, then add the chicken and roti." },
      {
        text: "Chop everything together with two metal spatulas, adding gravy as you go.",
        timerMinutes: 5,
      },
    ],
  },

  "pol-sambol": {
    serves: 4,
    description:
      "Fresh coconut rubbed with chilli, onion, lime and Maldive fish. It goes with almost everything on the table.",
    tags: ["Gluten-free", "Contains fish", "Contains coconut"],
    ingredients: [
      { amount: 2, unit: "cup", item: "freshly grated coconut" },
      { amount: 2, unit: "tsp", item: "chilli flakes" },
      { amount: 1, item: "small red onions", itemOne: "small red onion" },
      { amount: 1, unit: "tbsp", item: "Maldive fish flakes" },
      { amount: 1, unit: "tbsp", item: "lime juice" },
      { amount: 0.5, unit: "tsp", item: "salt" },
    ],
    steps: [
      { text: "Pound the onion, chilli flakes, Maldive fish and salt to a rough paste." },
      { text: "Add the coconut and rub it in with your fingers until evenly red." },
      { text: "Finish with lime juice and taste for salt and sourness." },
    ],
  },

  watalappan: {
    serves: 6,
    description:
      "A steamed custard of kithul jaggery, coconut milk and eggs, spiced with cardamom and nutmeg. The sweet of Ramadan and every celebration.",
    tags: ["Gluten-free", "Contains egg", "Contains nuts", "Contains coconut"],
    ingredients: [
      { amount: 250, unit: "g", item: "kithul jaggery, grated" },
      { amount: 0.5, unit: "cup", item: "water" },
      { amount: 1.5, unit: "cup", item: "thick coconut milk" },
      { amount: 5, item: "eggs", itemOne: "egg" },
      { amount: 4, item: "cardamom pods, crushed", itemOne: "cardamom pod, crushed" },
      { amount: 0.25, unit: "tsp", item: "nutmeg" },
      { amount: 2, unit: "tbsp", item: "cashews, chopped" },
    ],
    steps: [
      { text: "Melt the jaggery in the water over low heat, then let it cool.", timerMinutes: 5 },
      {
        text: "Whisk the eggs without letting them froth. Add the coconut milk, jaggery syrup and spices, then strain.",
      },
      { text: "Pour into a dish, scatter the cashews on top, cover with foil and steam until set.", timerMinutes: 45 },
      { text: "Cool, then chill before serving." },
    ],
  },
};

export function getRecipeDetail(slug: string): RecipeDetail | undefined {
  return DETAILS[slug];
}

// --- Scaling and formatting ---------------------------------------------------------------

const UNIT_LABELS: Record<Unit, [one: string, other: string]> = {
  cup: ["cup", "cups"],
  tbsp: ["tbsp", "tbsp"],
  tsp: ["tsp", "tsp"],
  g: ["g", "g"],
  ml: ["ml", "ml"],
  bunch: ["bunch", "bunches"],
  sprig: ["sprig", "sprigs"],
  clove: ["clove", "cloves"],
  piece: ["piece", "pieces"],
};

const FRACTIONS: Record<number, string> = { 0.25: "¼", 0.5: "½", 0.75: "¾" };

/** 1.5 -> "1½", 0.25 -> "¼", 3 -> "3". Rounds to the nearest quarter (minimum ¼). */
function formatQuantity(value: number) {
  const quarters = Math.max(1, Math.round(value * 4));
  const whole = Math.floor(quarters / 4);
  const frac = FRACTIONS[(quarters % 4) / 4] ?? "";
  return `${whole > 0 ? whole : ""}${frac}` || "0";
}

/** Scales an ingredient from `baseServes` to `servings`; returns the amount label and the item. */
export function scaleIngredient(ing: Ingredient, baseServes: number, servings: number) {
  if (ing.amount === undefined) return { amount: "", item: ing.item };

  const value = (ing.amount * servings) / baseServes;
  const metric = ing.unit === "g" || ing.unit === "ml";
  // Grams and millilitres: whole numbers, to the nearest 5 (10 above 100).
  const rounded = metric
    ? Math.max(5, Math.round(value / (value > 100 ? 10 : 5)) * (value > 100 ? 10 : 5))
    : Math.max(0.25, Math.round(value * 4) / 4);
  const qty = metric ? String(rounded) : formatQuantity(rounded);
  const plural = rounded > 1;

  if (!ing.unit) {
    return { amount: qty, item: !plural && ing.itemOne ? ing.itemOne : ing.item };
  }
  const [one, other] = UNIT_LABELS[ing.unit];
  return { amount: `${qty} ${plural ? other : one}`, item: ing.item };
}
