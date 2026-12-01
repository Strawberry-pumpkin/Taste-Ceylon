import { isSupabaseConfigured } from "@/lib/supabase/config";
import type { Auth } from "./auth";
import { mockAuth } from "./mock/auth";
import { supabaseAuth } from "./supabase/auth";

export const auth: Auth = isSupabaseConfigured() ? supabaseAuth : mockAuth;
