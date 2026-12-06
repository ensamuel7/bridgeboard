const CACHE = "bridgeboard-shell-v3";
const SHELL = ["/", "/index.html", "/favicon.svg", "/manifest.webmanifest", "/login-bg.svg", "/icons/icon-192.png", "/icons/apple-touch-icon.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

// respondWith must always get a Response: a miss falls through to the next copy, and finally to a network error.
async function firstCached(...requests) {
  for (const request of requests) {
    const hit = await caches.match(request);
    if (hit) return hit;
  }

  return Response.error();
}

async function navigate(request) {
  try {
    return await fetch(request);
  } catch {
    return firstCached("/index.html", "/");
  }
}

async function asset(request) {
  const cached = await caches.match(request);
  const network = fetch(request)
    .then((response) => {
      if (response.ok && new URL(request.url).origin === self.location.origin) {
        const copy = response.clone();
        void caches.open(CACHE).then((cache) => cache.put(request, copy));
      }

      return response;
    })
    .catch(() => cached ?? Response.error());

  return cached ?? network;
}

// The API and live socket are never cached here: the app keeps its own offline copy of data.
self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);

  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api") || url.pathname.startsWith("/live")) return;

  event.respondWith(request.mode === "navigate" ? navigate(request) : asset(request));
});
