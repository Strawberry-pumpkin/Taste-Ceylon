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

/**
 * Scans someone has left. Guests (not signed in) are counted per day; signed-in accounts per
 * calendar month, with the limit set by their plan.
 */
export interface ScanQuota {
  remaining: number;
  limit: number;
  /** "guest" = not signed in. */
  tier: "guest" | Plan;
}

/**
 * What the scan server action returns to the page.
 * `code: "guest-limit"`: a guest used today's free scans; `"plan-limit"`: an account used this
 * month's scans. No AI call was made in either case.
 */
export type ScanResponse = (
  | { result: DishRecognition }
  | { error: string; code?: "guest-limit" | "plan-limit" }
) & { quota?: ScanQuota };
