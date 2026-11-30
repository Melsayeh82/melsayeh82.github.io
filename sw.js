/* Service worker for the branch appraisal dashboard.
 * Freshness rules (do not change without thinking about the auto-reload):
 * - version.json: always network, never cached. The app polls it and reloads
 *   open tabs when the build id changes; caching it would break that.
 * - Navigations (index.html): network-first. The cache is only an offline
 *   fallback, so a new deploy always reaches the tab.
 * - Only the hashed build assets (./assets/*, content-hashed by the bundler)
 *   are served cache-first. Icons/manifest are network-first with an offline
 *   fallback.
 */
const SHELL_CACHE = "shell-v1";
const ASSET_CACHE = "assets-v1";

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((k) => k !== SHELL_CACHE && k !== ASSET_CACHE)
          .map((k) => caches.delete(k))
      );
      await self.clients.claim();
    })()
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  const path = url.pathname;

  // version.json: always straight to the network, never cached.
  if (path.endsWith("/version.json")) {
    event.respondWith(fetch(req, { cache: "no-store" }));
    return;
  }

  // Page navigations: network-first, cached shell only as offline fallback.
  if (req.mode === "navigate") {
    event.respondWith(
      (async () => {
        try {
          const fresh = await fetch(req, { cache: "no-store" });
          const copy = fresh.clone();
          caches
            .open(SHELL_CACHE)
            .then((c) => c.put(new Request("./index.html"), copy));
          return fresh;
        } catch (err) {
          const cached = await caches.match("./index.html");
          if (cached) return cached;
          throw err;
        }
      })()
    );
    return;
  }

  // Hashed build assets: cache-first (filenames change every build).
  if (path.includes("/assets/")) {
    event.respondWith(
      (async () => {
        const hit = await caches.match(req);
        if (hit) return hit;
        const resp = await fetch(req);
        if (resp.ok) {
          const copy = resp.clone();
          caches.open(ASSET_CACHE).then((c) => c.put(req, copy));
        }
        return resp;
      })()
    );
    return;
  }

  // Icons, manifest, og image: network-first, cache as offline fallback.
  if (
    path.includes("/icons/") ||
    path.endsWith("/manifest.webmanifest") ||
    path.endsWith("/og.png")
  ) {
    event.respondWith(
      (async () => {
        try {
          const resp = await fetch(req);
          if (resp.ok) {
            const copy = resp.clone();
            caches.open(ASSET_CACHE).then((c) => c.put(req, copy));
          }
          return resp;
        } catch (err) {
          const cached = await caches.match(req);
          if (cached) return cached;
          throw err;
        }
      })()
    );
    return;
  }
});
