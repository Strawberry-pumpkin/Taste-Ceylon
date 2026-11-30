export interface DishMatch {
  dishId: string;
  name: string;
  /** 0 to 1 */
  confidence: number;
}

export interface DishRecognition extends DishMatch {
  sinhalaName: string;
  ingredients: string[];
  allergens: string[];
  alternatives: DishMatch[];
}

/** What the scan server action returns to the page. */
export type ScanResponse = { result: DishRecognition } | { error: string };
