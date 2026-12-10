import "server-only";

// Dodo Payments REST API, called with fetch (no SDK). https://docs.dodopayments.com/api-reference
//
// The app only starts checkouts and opens the billing page. Plans change in the Supabase Edge
// Function supabase/functions/dodo-webhook, which Dodo calls with each event.
//
// Env vars (server only, never NEXT_PUBLIC_):
//   DODO_PAYMENTS_API_KEY        Developer > API Keys (dodo_test_… or dodo_live_…)
//   DODO_PAYMENTS_ENVIRONMENT    "test_mode" (default) or "live_mode"
//   DODO_PRO_PRODUCT_ID          the $20 monthly Pro product (pdt_…), from the same mode as the key
//                                (only Pro needs it; class products are created by the app, see class-products.ts)

const BASE_URLS = {
  test_mode: "https://test.dodopayments.com",
  live_mode: "https://live.dodopayments.com",
} as const;

export type DodoMode = keyof typeof BASE_URLS;

/** API access (key and mode). Enough for class purchases; Pro also needs DODO_PRO_PRODUCT_ID. */
export function getDodoApi() {
  const apiKey = process.env.DODO_PAYMENTS_API_KEY?.trim();
  if (!apiKey) return null;
  // Test mode unless live is asked for explicitly, so a missing setting never charges real cards.
  const mode: DodoMode = process.env.DODO_PAYMENTS_ENVIRONMENT?.trim() === "live_mode" ? "live_mode" : "test_mode";
  return { apiKey, mode, baseUrl: BASE_URLS[mode] };
}

export function getDodoConfig() {
  const api = getDodoApi();
  const productId = process.env.DODO_PRO_PRODUCT_ID?.trim();
  if (!api || !productId) return null;
  return { ...api, productId };
}

export async function dodoFetch<T>(
  path: string,
  init: { method?: "GET" | "POST"; body?: unknown } = {},
): Promise<T> {
  const config = getDodoApi();
  if (!config) throw new Error("Dodo Payments is not configured");
  const response = await fetch(`${config.baseUrl}${path}`, {
    method: init.method ?? "GET",
    headers: {
      Authorization: `Bearer ${config.apiKey}`,
      "Content-Type": "application/json",
    },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
    cache: "no-store",
  });
  if (!response.ok) {
    // The body explains the error (bad product id, wrong mode…); it holds no secrets.
    const detail = (await response.text()).slice(0, 500);
    throw new Error(`Dodo ${init.method ?? "GET"} ${path.split("?")[0]} failed: ${response.status} ${detail}`);
  }
  return (await response.json()) as T;
}
