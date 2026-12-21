/* Service Worker — แคชทุกไฟล์ไว้ใช้แบบออฟไลน์ (cache-first)
 * เวลาแก้ไขไฟล์ในแอป ให้เปลี่ยนเลข CACHE_VERSION ด้านล่างเพื่อให้เครื่องผู้ใช้โหลดเวอร์ชันใหม่ */
const CACHE_VERSION = 'v1';
const CACHE = 'sdv-companion-' + CACHE_VERSION;

const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/style.css',
  './js/logic.js',
  './js/store.js',
  './js/ui.js',
  './js/dashboard.js',
  './js/checklists.js',
  './js/crops.js',
  './js/builder.js',
  './js/database.js',
  './js/app.js',
  './data/meta.js',
  './data/npcs.js',
  './data/crops.js',
  './data/fish.js',
  './data/bundles.js',
  './data/museum.js',
  './data/buildings.js',
  './data/perfection.js',
  './data/calendar.js',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/logo.jpg',
  './icons/apple-touch-icon.png',
  './icons/favicon-32.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.indexOf('sdv-companion-') === 0 && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      const cached = await cache.match(req, { ignoreSearch: true });
      if (cached) return cached;
      try {
        const res = await fetch(req);
        if (res && res.ok) cache.put(req, res.clone());
        return res;
      } catch (err) {
        if (req.mode === 'navigate') {
          const fallback = await cache.match('./index.html');
          if (fallback) return fallback;
        }
        throw err;
      }
    })()
  );
});
