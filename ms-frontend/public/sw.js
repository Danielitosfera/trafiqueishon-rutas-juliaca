// Service worker minimo: la app se puede instalar y la carcasa abre sin red.
// Nunca guarda la API (posiciones y tiempos de llegada siempre en vivo): solo archivos propios del mismo origen.
const CACHE = 'trafiqueishon-v1';
self.addEventListener('install', e => { e.waitUntil(self.skipWaiting()); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;       // la API esta en otro origen (gateway :8080)
  e.respondWith(fetch(r).then(res => {                                    // red primero: siempre la version nueva
    if (res.ok) { const copia = res.clone(); caches.open(CACHE).then(c => c.put(r, copia)); }
    return res;
  }).catch(() => caches.match(r).then(x => x || caches.match('/index.html'))));
});
