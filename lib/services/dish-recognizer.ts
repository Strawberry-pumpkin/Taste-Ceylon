import type { Plan } from "@/lib/pricing";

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

/** Scans an account has left this calendar month, with the limit set by its plan. */
export interface ScanQuota {
  remaining: number;
  limit: number;
  tier: Plan;
}

/**
 * What the scan server action returns to the page.
 * `code: "plan-limit"`: the account used this month's scans; no AI call was made.
 */
export type ScanResponse = (
  | { result: DishRecognition }
  | { error: string; code?: "plan-limit" }
) & { quota?: ScanQuota };
