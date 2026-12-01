"use client";

import { createBrowserClient } from "@supabase/ssr";
import { getSupabaseConfig } from "./config";

let cachedClient: ReturnType<typeof createBrowserClient> | null = null;

/**
 * Browser Supabase client (anon / publishable key only).
 * Returns null if NEXT_PUBLIC_SUPABASE_URL / ANON_KEY are not configured yet.
 */
export function createBrowserSupabaseClient() {
  if (cachedClient) return cachedClient;
  const config = getSupabaseConfig();
  if (!config) return null;
  cachedClient = createBrowserClient(config.url, config.anonKey);
  return cachedClient;
}
