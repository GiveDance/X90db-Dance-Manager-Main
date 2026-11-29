const BUILD_ID = "__DANCE_BUILD_ID__";
const PRECACHE = [];
const CACHE_PREFIX = "learndance-";
const CACHE = `${CACHE_PREFIX}${BUILD_ID}`;
const SCOPE = self.registration.scope;

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    if (PRECACHE.length === 0) throw new Error("Run the full production build to generate the offline asset manifest.");
    try {
      const cache = await caches.open(CACHE);
      await cache.addAll(PRECACHE.map((path) => new Request(new URL(path, SCOPE).href, { cache: "reload" })));
      await self.skipWaiting();
    } catch (error) {
      await caches.delete(CACHE);
      throw error;
    }
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = (await caches.keys()).filter((key) => key.startsWith(CACHE_PREFIX));
    const previous = keys.filter((key) => key !== CACHE).at(-1);
    await Promise.all(keys.filter((key) => key !== CACHE && key !== previous).map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

async function navigate(request) {
  let response;
  try {
    response = await fetch(request, { cache: "no-cache" });
    if (response.ok) return response;
  } catch {}
  const cache = await caches.open(CACHE);
  const cached = await cache.match(request, { ignoreSearch: true })
    ?? await cache.match(new URL("index.html", SCOPE).href);
  return cached ?? response ?? Response.error();
}

async function asset(request) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(request);
  if (cached) return cached;
  if (new URL(request.url).pathname.startsWith(new URL("_next/static/", SCOPE).pathname)) {
    const previous = await caches.match(request);
    if (previous) return previous;
  }
  try {
    const response = await fetch(request);
    if (response.ok && response.status !== 206) await cache.put(request, response.clone()).catch(() => {});
    return response;
  } catch {
    return Response.error();
  }
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(request.mode === "navigate" ? navigate(request) : asset(request));
});
