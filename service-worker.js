const CACHE_VERSION = "crashlift-v81";
const CORE_ASSETS = [
  "/",
  "/index.html",
  "/styles.css?v=20260508a",
  "/script.js?v=20260508a",
  "/manifest.webmanifest",
  "/assets/icons/crashlift-logo.png",
  "/assets/icons/crashlift-logo.svg",
  "/assets/icons/crashlift-logo-full.png",
  "/assets/icons/crashlift-logo-full-trim.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION).then((cache) => cache.addAll(CORE_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.map((key) => {
          if (key !== CACHE_VERSION) return caches.delete(key);
          return Promise.resolve();
        })
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/")) return;
  if (url.pathname.startsWith("/downloads/")) return;

  const isDocument = req.mode === "navigate" || req.destination === "document";
  const isLiveAsset = url.pathname === "/index.html" || url.pathname.endsWith(".js") || url.pathname.endsWith(".css");

  if (isDocument || isLiveAsset) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.status === 200 && res.type === "basic") {
            const cloned = res.clone();
            caches.open(CACHE_VERSION).then((cache) => cache.put(req, cloned)).catch(() => {});
          }
          return res;
        })
        .catch(async () => {
          const cached = await caches.match(req);
          if (cached) return cached;
          return caches.match("/index.html");
        })
    );
    return;
  }

  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req)
        .then((res) => {
          if (!res || res.status !== 200 || res.type !== "basic") return res;
          const cloned = res.clone();
          caches.open(CACHE_VERSION).then((cache) => cache.put(req, cloned)).catch(() => {});
          return res;
        })
        .catch(() => caches.match("/index.html"));
    })
  );
});

self.addEventListener("message", (event) => {
  if (event?.data?.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});
