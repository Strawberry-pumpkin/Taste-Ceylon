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

export interface DishRecognizer {
  /** Returns null when the photo is not a dish we know. Throws when the service fails. */
  identify(image: { data: Uint8Array; mimeType: string }): Promise<DishRecognition | null>;
}

/** What the scan server action returns to the page. */
export type ScanResponse = { result: DishRecognition } | { error: string };
