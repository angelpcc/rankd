// Cache only the offline screen. Authenticated pages and API responses stay
// network-only: an offline fallback must never present another user's data.
// La marca de abajo se cambia al publicar por el número de la versión: el archivo
// cambia en cada publicación y el navegador instala el nuevo él solo.
const CACHE = 'rankd-offline-__APP_BUILD__';
const OFFLINE_URL = new URL('offline.html', self.registration.scope).href;
self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.add(OFFLINE_URL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(key => key.startsWith('rankd-') && key !== CACHE).map(key => caches.delete(key))
  )).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET' || event.request.mode !== 'navigate') return;
  const url = new URL(event.request.url);
  const scope = new URL(self.registration.scope);
  if (url.origin !== scope.origin || url.pathname.startsWith(scope.pathname + 'api/')) return;
  event.respondWith(fetch(event.request).catch(async () =>
    (await caches.match(OFFLINE_URL)) || new Response('Sin conexión / Offline', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
  ));
});
