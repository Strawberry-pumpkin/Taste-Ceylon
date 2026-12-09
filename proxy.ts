import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseConfig } from "@/lib/supabase/config";
import { MOCK_AAL_COOKIE, MOCK_ROLE_COOKIE } from "@/lib/services/mock/constants";
import { STAFF_ROLES } from "@/lib/services/auth";
import { LANG_COOKIE, isUiLang, pickLang, type UiLang } from "@/lib/i18n/config";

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

/**
 * Requests that are not pages: route handlers, metadata files and anything with a file
 * extension. They live outside app/[lang] and are never rewritten.
 */
function isPage(pathname: string): boolean {
  if (/\.[a-z0-9]+$/i.test(pathname)) return false;
  return !["/api", "/auth", "/icons", "/apple-icon", "/manifest"].some((p) => matchesPrefix(pathname, p));
}

/**
 * Interface language. URLs carry no language: `/recipes` is rewritten to `/{lang}/recipes`
 * (app/[lang]) from the `rasa.lang` cookie, else the browser's Accept-Language, else English.
 * Every page is prerendered once per language, and links stay the same for everyone.
 */
function routeLanguage(request: NextRequest): { redirect?: NextResponse; lang: UiLang } {
  const { pathname } = request.nextUrl;
  const [, first, ...rest] = pathname.split("/");

  // A shared `/fr/recipes` link: remember French, then show the plain URL.
  if (isUiLang(first)) {
    const url = request.nextUrl.clone();
    url.pathname = `/${rest.join("/")}`;
    const redirect = NextResponse.redirect(url);
    redirect.cookies.set(LANG_COOKIE, first, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
    return { redirect, lang: first };
  }

  const saved = request.cookies.get(LANG_COOKIE)?.value;
  return { lang: isUiLang(saved) ? saved : pickLang(request.headers.get("accept-language")) };
}

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  let response: NextResponse;
  if (isPage(pathname)) {
    const { redirect, lang } = routeLanguage(request);
    if (redirect) return redirect;
    const url = request.nextUrl.clone();
    url.pathname = pathname === "/" ? `/${lang}` : `/${lang}${pathname}`;
    response = NextResponse.rewrite(url, { request });
  } else {
    response = NextResponse.next({ request });
  }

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
    const isStaffRole = userRole !== undefined && (STAFF_ROLES as readonly string[]).includes(userRole);
    if (!claims || !isStaffRole) {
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
