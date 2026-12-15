/* ==========================================================================
   Service Worker de Manjar-Soft para funcionamiento sin conexión (PWA)
   ========================================================================== */
const NOMBRE_CACHE = 'manjar-soft-pwa-v1';
const RECURSOS_LOCALES = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon.svg',
  './icon-192.png',
  './icon-512.png'
];

self.addEventListener('install', (evento) => {
  evento.waitUntil(
    caches.open(NOMBRE_CACHE).then((cache) => cache.addAll(RECURSOS_LOCALES))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (evento) => {
  evento.waitUntil(
    caches.keys().then((claves) =>
      Promise.all(
        claves
          .filter((clave) => clave !== NOMBRE_CACHE)
          .map((claveObsoleta) => caches.delete(claveObsoleta))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (evento) => {
  if (evento.request.method !== 'GET') return;

  const url = new URL(evento.request.url);

  // Para navegación HTML: red primero con respaldo inmediato en caché offline
  if (evento.request.mode === 'navigate') {
    evento.respondWith(
      fetch(evento.request)
        .then((respuesta) => {
          const copia = respuesta.clone();
          caches.open(NOMBRE_CACHE).then((cache) => cache.put('./index.html', copia));
          return respuesta;
        })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  // Para recursos locales y tipografías: caché primero con actualización en segundo plano
  if (url.origin === self.location.origin || url.hostname.includes('fonts.g')) {
    evento.respondWith(
      caches.match(evento.request).then((enCache) => {
        const peticionRed = fetch(evento.request)
          .then((respuestaRed) => {
            if (respuestaRed && (respuestaRed.ok || respuestaRed.type === 'opaque')) {
              const copia = respuestaRed.clone();
              caches.open(NOMBRE_CACHE).then((cache) => cache.put(evento.request, copia));
            }
            return respuestaRed;
          })
          .catch(() => enCache);

        return enCache || peticionRed;
      })
    );
  }
});
