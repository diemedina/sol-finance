// BASE, VERSION and PRECACHE are injected from the production build.
const CACHE_PREFIX = `solfolio:${BASE}:`;
const CACHE_NAME = `${CACHE_PREFIX}${VERSION}`;
const PRECACHE_URLS = new Set(
  PRECACHE.map((path) => new URL(path, self.location.origin).href),
);

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      try {
        const cache = await caches.open(CACHE_NAME);
        await cache.addAll(PRECACHE);
      } catch (error) {
        // Do not leave a partial cache or replace the working installed version.
        await caches.delete(CACHE_NAME);
        throw error;
      }
    })(),
  );
  // Updates wait until existing app windows close, keeping each build consistent.
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
          .map((key) => caches.delete(key)),
      );
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  // Financial data, APIs and other applications always use the network.
  if (
    request.method !== "GET" ||
    url.origin !== self.location.origin ||
    !url.pathname.startsWith(BASE) ||
    url.pathname.startsWith(`${BASE}api/`)
  )
    return;
  const key = `${url.origin}${url.pathname}`;
  if (request.mode === "navigate") {
    event.respondWith(
      (async () => {
        try {
          return await fetch(request);
        } catch {
          const cache = await caches.open(CACHE_NAME);
          return (
            (await cache.match(key)) ??
            (await cache.match(`${BASE}offline/`)) ??
            Response.error()
          );
        }
      })(),
    );
  } else if (PRECACHE_URLS.has(key)) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE_NAME);
        return (await cache.match(key)) ?? fetch(request);
      })(),
    );
  }
});
