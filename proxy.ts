import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseConfig } from "@/lib/supabase/config";
import { MOCK_AAL_COOKIE, MOCK_ROLE_COOKIE } from "@/lib/services/mock/constants";
import { STAFF_ROLES } from "@/lib/services/auth";

// Home, Recipes and About stay public; scanning needs an account.
const PROTECTED_USER_PREFIXES = ["/profile", "/studio", "/checkout", "/scan"];
const ADMIN_PREFIX = "/admin";

function matchesPrefix(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

function redirectWithCookies(source: NextResponse, url: URL): NextResponse {
  const redirect = NextResponse.redirect(url);
  for (const cookie of source.cookies.getAll()) {
    redirect.cookies.set(cookie);
  }
  return redirect;
}

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const response = NextResponse.next({ request });

  const config = getSupabaseConfig();
  if (!config) {
    // Local mock mode when Supabase env vars are not set yet.
    const role = request.cookies.get(MOCK_ROLE_COOKIE)?.value ?? process.env.MOCK_SESSION_ROLE;
    const mockAal = request.cookies.get(MOCK_AAL_COOKIE)?.value;

    if (matchesPrefix(pathname, ADMIN_PREFIX)) {
      const isStaffRole = role !== undefined && (STAFF_ROLES as readonly string[]).includes(role);
      const hasAal2 = mockAal === "aal2" || Boolean(process.env.MOCK_SESSION_ROLE);
      if (!isStaffRole || !hasAal2) {
        const url = new URL("/staff/login", request.url);
        url.searchParams.set("next", `${pathname}${search}`);
        return NextResponse.redirect(url);
      }
      return response;
    }

    if (PROTECTED_USER_PREFIXES.some((prefix) => matchesPrefix(pathname, prefix)) && !role) {
      const url = new URL("/login", request.url);
      url.searchParams.set("next", `${pathname}${search}`);
      return NextResponse.redirect(url);
    }

    return response;
  }

  const supabase = createServerClient(config.url, config.publishableKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
      },
    },
  });

  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims as Record<string, unknown> | undefined;

  if (matchesPrefix(pathname, ADMIN_PREFIX)) {
    const userRole = typeof claims?.user_role === "string" ? claims.user_role : undefined;
    const aal = typeof claims?.aal === "string" ? claims.aal : undefined;
    const isStaffRole = userRole !== undefined && (STAFF_ROLES as readonly string[]).includes(userRole);
    if (!claims || !isStaffRole || aal !== "aal2") {
      const url = new URL("/staff/login", request.url);
      return redirectWithCookies(response, url);
    }
    return response;
  }

  if (PROTECTED_USER_PREFIXES.some((prefix) => matchesPrefix(pathname, prefix)) && !claims) {
    const url = new URL("/login", request.url);
    url.searchParams.set("next", `${pathname}${search}`);
    return redirectWithCookies(response, url);
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
