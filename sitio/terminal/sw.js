/* Service worker de la demo de GitHub Pages (el exportador lo publica como terminal/sw.js; la terminal local no lo
   registra). Red primero: siempre pide la versión publicada y guarda una copia; sin conexión, abre lo ya visitado.
   No guarda nada fuera de la demo ni datos del visitante (eso vive en su localStorage). */
"use strict";
const CACHE = "lynx-demo-v1";
const RAIZ = self.registration.scope;

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || !req.url.startsWith(RAIZ)) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const r = await fetch(req, { cache: "no-store" });
      if (r.ok && r.type === "basic") cache.put(req, r.clone());
      return r;
    } catch {
      const guardada = await cache.match(req);
      if (guardada) return guardada;
      if (req.mode === "navigate") return (await cache.match(RAIZ)) || (await cache.match(RAIZ + "index.html")) || Response.error();
      return Response.error();
    }
  })());
});
