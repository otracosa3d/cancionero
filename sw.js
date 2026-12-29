// Permite abrir el cancionero sin internet: usa la red si hay, y la copia guardada si no.
const CACHE = "cancionero-5";
self.addEventListener("install", e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(["./", "importar.js?v=5", "salas.js?v=5"].map(u => new Request(u, { cache: "reload" }))))); });
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  const propia = new URL(e.request.url).origin === location.origin; // lo propio se revisa siempre en la red, para no quedar con una versión vieja
  e.respondWith((propia ? fetch(e.request.url, { cache: "no-cache" }) : fetch(e.request)).then(r => {
    const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copy)).catch(() => {})); return r;
  }).catch(async () => (await caches.match(e.request)) || (e.request.mode === "navigate" && await caches.match("./")) || Response.error()));
});
