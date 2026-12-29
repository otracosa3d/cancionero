// Permite abrir el cancionero sin internet: usa la red si hay, y la copia guardada si no.
const CACHE = "cancionero-4";
self.addEventListener("install", e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(["./", "importar.js", "salas.js"]))); });
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  e.respondWith(fetch(e.request).then(r => {
    const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copy)).catch(() => {})); return r;
  }).catch(async () => (await caches.match(e.request)) || (e.request.mode === "navigate" && await caches.match("./")) || Response.error()));
});
