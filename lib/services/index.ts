import { isSupabaseConfigured } from "@/lib/supabase/config";
import type { Auth } from "./auth";
import type { DishRecognizer } from "./dish-recognizer";
import type { Entitlements } from "./entitlements";
import { geminiDishRecognizer } from "./gemini/dish-recognizer";
import type { LiveSessions } from "./live-sessions";
import { mockAuth } from "./mock/auth";
import { mockEntitlements } from "./mock/entitlements";
import { mockLiveSessions } from "./mock/live-sessions";
import { getDodoApi } from "./dodo/client";
import { dodoPayments } from "./dodo/payments";
import { mockPayments } from "./mock/payments";
import type { Payments } from "./payments";
import { supabaseAuth } from "./supabase/auth";
import { supabaseEntitlements } from "./supabase/entitlements";
import { supabaseLiveSessions } from "./supabase/live-sessions";

const supabase = isSupabaseConfigured();

export const auth: Auth = supabase ? supabaseAuth : mockAuth;

// Without Supabase, everyone signed in may watch (see the warning in ./mock/entitlements.ts).
export const entitlements: Entitlements = supabase ? supabaseEntitlements : mockEntitlements;

export const liveSessions: LiveSessions = supabase ? supabaseLiveSessions : mockLiveSessions;

// Server only. Dodo once DODO_PAYMENTS_API_KEY is set (Pro also needs DODO_PRO_PRODUCT_ID; see ./dodo/client.ts).
export const payments: Payments = getDodoApi() ? dodoPayments : mockPayments;

// Server only: the recognizer imports "server-only", so client components cannot use this.
// Needs GEMINI_API_KEY (and optionally GEMINI_MODEL) in the environment.
export const dishRecognizer: DishRecognizer = geminiDishRecognizer;
