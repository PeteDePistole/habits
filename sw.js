// Leima â€“ vÃ¤limuisti, jotta sovellus aukeaa myÃ¶s ilman verkkoa.
const CACHE = 'leima-v5';
const SHELL = [
  './', 'index.html', 'styles.css', 'icons.js', 'app.js', 'manifest.webmanifest',
  'icons/logo.png', 'icons/icon-32.png', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys =>
    Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});

// Omat tiedostot: verkko ensin, jotta pÃ¤ivitykset nÃ¤kyvÃ¤t heti; vÃ¤limuisti ilman verkkoa.
// Fontit: vÃ¤limuisti ensin.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const own = new URL(e.request.url).origin === self.location.origin;
  e.respondWith(caches.open(CACHE).then(async cache => {
    const hit = await cache.match(e.request, { ignoreSearch: own });
    if (!own && hit) return hit;
    try {
      const res = await fetch(e.request);
      if (res.ok || res.type === 'opaque') cache.put(e.request, res.clone());
      return res;
    } catch (err) {
      if (hit) return hit;
      throw err;
    }
  }));
});
