/* Neo Gravity - Service Worker
 * Estrategia: cache-first para los recursos del juego, con fallback a red.
 * Permite jugar offline una vez cargado.
 */
const CACHE_VERSION = 'neo-gravity-v1';
const PRECACHE = [
  './',
  './game1.html',
  './manifest.json',
  './icon.svg',
  './icon-192.png',
  './icon-512.png',
  './apple-touch-icon.png',
  './favicon-32.png',
  './og-image.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION)
      .then((cache) => cache.addAll(PRECACHE).catch(() => {
        // Si algún recurso falla (p.ej. en hosts cross-origin), no abortamos la instalación.
      }))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(
      keys.filter((k) => k !== CACHE_VERSION).map((k) => caches.delete(k))
    )).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  // Solo manejamos GET del mismo origen
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;

  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((res) => {
        // Cacheamos respuestas válidas para futuros usos
        if (res && res.status === 200 && res.type === 'basic') {
          const clone = res.clone();
          caches.open(CACHE_VERSION).then((cache) => cache.put(req, clone));
        }
        return res;
      }).catch(() => {
        // Si todo falla y hay una página principal cacheada, devolverla
        return caches.match('./game1.html');
      });
    })
  );
});
