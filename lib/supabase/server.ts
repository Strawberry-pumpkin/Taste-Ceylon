import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { getSupabaseConfig } from "./config";

/**
 * Server Supabase client bound to Next.js cookies().
 * Safe inside Server Components (inside <Suspense>), Server Actions, and Route Handlers.
 */
export async function createServerSupabaseClient() {
  // Supabase auth reads the current time (Date.now) to check token expiry, and callers such as
  // the scan allowance read it too. Cookies alone still let Next.js prerender with them, so mark
  // this as request-time work first, even in mock mode (no config).
  await connection();

  const config = getSupabaseConfig();
  if (!config) return null;

  const cookieStore = await cookies();
  return createServerClient(config.url, config.publishableKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Called from a Server Component where cookie mutation is ignored;
          // proxy.ts handles refreshing the auth cookies on every request.
        }
      },
    },
  });
}
