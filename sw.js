// Erzeugt von tools/build.mjs aus src/ – nicht von Hand ändern.
// Service Worker: hält das Spiel für den Start ohne Netz vor. Die Versionskennung setzt das Bauskript ein.
const VERSION = 'd737fbc3';
const CACHE = 'insularium-' + VERSION;
const FILES = ["./","index.html","game.js?v=d737fbc3","vendor/three.min.js","vendor/OrbitControls.js","fonts/figtree-latin-wght-normal.woff2","fonts/bricolage-grotesque-latin-opsz-normal.woff2","manifest.webmanifest","favicon.png","apple-touch-icon.png","icon-192.png"];

self.addEventListener('install', event => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then(cache => cache.addAll(FILES))
      .then(() => self.skipWaiting())
  );
});
self.addEventListener('activate', event => {
  event.waitUntil(
    caches
      .keys()
      .then(keys =>
        Promise.all(keys.filter(k => (k.startsWith('insularium-') || k.startsWith('diorama-')) && k !== CACHE).map(k => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});
self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== location.origin) return;
  // die Versionsabfrage muss immer die echte Antwort sehen
  if (url.pathname.endsWith('/version.json')) return;
  if (request.mode === 'navigate') {
    // Seite: erst das Netz, damit Aktualisierungen ankommen; ohne Netz die vorgehaltene Fassung
    event.respondWith(fetch(request).catch(() => caches.match('index.html', { cacheName: CACHE })));
    return;
  }
  event.respondWith(
    caches.match(request, { cacheName: CACHE }).then(
      hit =>
        hit ||
        fetch(request).then(response => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE).then(cache => cache.put(request, copy));
          }
          return response;
        })
    )
  );
});
