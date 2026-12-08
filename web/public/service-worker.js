const CACHE_NAME = "gestao-portas-v1";
const FILES_TO_CACHE = [
  "/",
  "/dashboard",
  "/propostas",
  "/propostas/nova",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.add(FILES_TO_CACHE))
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;

  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      if (cachedResponse) return cachedResponse;
      return fetch(event.request);
    })
  );
});