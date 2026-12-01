/* Rasa service worker: offline page + cached assets and recently visited public pages.
 * Registered in production only, by components/pwa/PwaSetup.tsx.
 *
 * - App code, CSS and fonts (/_next/static/...): cache first. File names are content
 *   hashed, so a cached copy is never stale.
 * - Images: stale while revalidate, capped at MAX_IMAGES.
 * - Public pages: network first; offline, the last copy you opened; else /offline.
 *   Private pages (profile, bookings, checkout, live, studio, admin, auth) are never cached.
 * - Everything else (server actions, React Server Component fetches, other origins) passes
 *   straight to the network.
 *
 * Bump VERSION to drop every cache on the next visit.
 */

const VERSION = "v1";
const STATIC_CACHE = `rasa-static-${VERSION}`;
const IMAGE_CACHE = `rasa-images-${VERSION}`;
const PAGE_CACHE = `rasa-pages-${VERSION}`;
const CACHES = [STATIC_CACHE, IMAGE_CACHE, PAGE_CACHE];

const OFFLINE_URL = "/offline";
const MAX_IMAGES = 80;
const MAX_PAGES = 40;

/** Pages that are the same for everyone, so a cached copy is safe to show offline. */
const PUBLIC_PAGE = /^\/($|(recipes|classes|about|legal|scan)(\/|$))/;

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(STATIC_CACHE);
      const response = await fetch(OFFLINE_URL, { cache: "reload" });
      if (!response.ok) throw new Error("Could not fetch the offline page");
      // Also cache the CSS, JS and fonts the offline page needs, so it renders styled.
      const html = await response.clone().text();
      const assets = [...new Set(html.match(/\/_next\/static\/[^"'\s)\\]+/g) ?? [])];
      await cache.put(OFFLINE_URL, response);
      await Promise.allSettled(assets.map((url) => cache.add(url)));
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(
        names
          .filter((name) => name.startsWith("rasa-") && !CACHES.includes(name))
          .map((name) => caches.delete(name)),
      );
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  // React Server Component payloads (client-side navigation). If they fail offline, Next
  // falls back to a full page load, which the navigation branch below handles.
  if (request.headers.get("RSC") === "1" || url.searchParams.has("_rsc")) return;

  if (request.mode === "navigate") {
    event.respondWith(handlePage(request, url));
    return;
  }
  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(cacheFirst(request));
    return;
  }
  if (request.destination === "image" || url.pathname.startsWith("/_next/image")) {
    event.respondWith(staleWhileRevalidate(event, request));
  }
});

async function handlePage(request, url) {
  const cacheable = PUBLIC_PAGE.test(url.pathname);
  try {
    const response = await fetch(request);
    if (cacheable && isStorable(response)) {
      const cache = await caches.open(PAGE_CACHE);
      await cache.put(request, response.clone());
      await trim(cache, MAX_PAGES);
    }
    return response;
  } catch {
    const cached = cacheable ? await caches.match(request, { cacheName: PAGE_CACHE }) : null;
    return cached ?? (await caches.match(OFFLINE_URL)) ?? Response.error();
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(STATIC_CACHE);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (isStorable(response)) await cache.put(request, response.clone());
  return response;
}

async function staleWhileRevalidate(event, request) {
  const cache = await caches.open(IMAGE_CACHE);
  const cached = await cache.match(request);
  const refresh = fetch(request)
    .then(async (response) => {
      if (isStorable(response)) {
        await cache.put(request, response.clone());
        await trim(cache, MAX_IMAGES);
      }
      return response;
    })
    .catch(() => cached ?? Response.error());
  if (cached) {
    event.waitUntil(refresh);
    return cached;
  }
  return refresh;
}

/** Only plain, successful same-origin responses (no redirects, errors or opaque bodies). */
function isStorable(response) {
  return response.ok && response.type === "basic" && !response.redirected;
}

/** Drop the oldest entries beyond `max` (Cache keys come back in insertion order). */
async function trim(cache, max) {
  const keys = await cache.keys();
  await Promise.all(keys.slice(0, Math.max(0, keys.length - max)).map((key) => cache.delete(key)));
}
