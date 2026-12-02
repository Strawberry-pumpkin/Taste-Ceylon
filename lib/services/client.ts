// Browser-safe services (lib/services/index.ts is server only: it reads cookies).
// Supabase when NEXT_PUBLIC_SUPABASE_* are set, otherwise everything stays on this device.

import { isSupabaseConfigured } from "@/lib/supabase/config";
import { mockSavedRecipes } from "./mock/saved-recipes";
import { mockScanHistory } from "./mock/scan-history";
import type { SavedRecipes } from "./saved-recipes";
import type { ScanHistory } from "./scan-history";
import { supabaseSavedRecipes } from "./supabase/saved-recipes";
import { supabaseScanHistory } from "./supabase/scan-history";

export const scanHistory: ScanHistory = isSupabaseConfigured()
  ? supabaseScanHistory
  : mockScanHistory;

export const savedRecipes: SavedRecipes = isSupabaseConfigured()
  ? supabaseSavedRecipes
  : mockSavedRecipes;
