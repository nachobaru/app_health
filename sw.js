// Service worker: guarda la app para abrirla sin conexión.
// Sube la versión cuando cambien los archivos para forzar la actualización.
const CACHE = 'grizz-v35';
const ASSETS = ['./', 'index.html', 'css/styles.css', 'css/tour.css', 'css/body.css', 'js/tour.js', 'js/cub.js', 'js/scenes.js', 'js/body.js', 'js/timed.js', 'js/guide.js', 'js/progress.js', 'js/app.js', 'js/store.js', 'js/config.js', 'js/native.js', 'manifest.webmanifest', 'icons/logo.png', 'icons/bear-mark.png', 'icons/osezno.png', 'icons/press/oso.webp', 'icons/press/oso-cabeza.webp', 'icons/press/oso-boca.webp', 'icons/press/oso-brazo.webp', 'icons/press/oso-puno.webp', 'icons/press/osezno.webp', 'icons/press/osezno-cabeza.webp', 'icons/press/osezno-brazo.webp', 'icons/press/osezno-manga.webp', 'icons/press/disco.webp', 'icons/favicon-32.png', 'icons/icon-192.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// Red primero para la app (siempre la última versión si hay conexión), caché si no.
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(
    fetch(e.request).then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return r; })
      .catch(() => caches.match(e.request).then(r => r || caches.match('index.html')))
  );
});
