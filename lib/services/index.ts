import { isSupabaseConfigured } from "@/lib/supabase/config";
import type { Auth } from "./auth";
import type { DishRecognizer } from "./dish-recognizer";
import { geminiDishRecognizer } from "./gemini/dish-recognizer";
import { mockAuth } from "./mock/auth";
import { supabaseAuth } from "./supabase/auth";

export const auth: Auth = isSupabaseConfigured() ? supabaseAuth : mockAuth;
import { ollamaDishRecognizer } from "./ollama/dish-recognizer";

// Server only: both recognizers import "server-only", so client components cannot use this.
// DISH_RECOGNIZER=ollama in .env.local uses a local model for testing; anything else uses Gemini.
export const dishRecognizer: DishRecognizer =
  process.env.DISH_RECOGNIZER === "ollama" ? ollamaDishRecognizer : geminiDishRecognizer;
