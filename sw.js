/* Service Worker — แคชทุกไฟล์ไว้ใช้แบบออฟไลน์ (cache-first)
 * เวลาแก้ไขไฟล์ในแอป ให้เปลี่ยนเลข CACHE_VERSION ด้านล่างเพื่อให้เครื่องผู้ใช้โหลดเวอร์ชันใหม่ */
const CACHE_VERSION = 'v2';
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
  './js/fx.js',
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
  './assets/bg/fall.jpg',
  './assets/bg/spring.jpg',
  './assets/bg/summer.jpg',
  './assets/bg/winter.jpg',
  './assets/ui/arrow-down.png',
  './assets/ui/arrow-left.png',
  './assets/ui/arrow-right.png',
  './assets/ui/arrow-up.png',
  './assets/ui/btn-gold.png',
  './assets/ui/btn-wood.png',
  './assets/ui/frame-wood.png',
  './assets/ui/paper.png',
  './assets/ui/tab-ribbon.png',
  './assets/ic/backpack.png',
  './assets/ic/book.png',
  './assets/ic/bowl-green.png',
  './assets/ic/bowl.png',
  './assets/ic/box-on.png',
  './assets/ic/box.png',
  './assets/ic/bread.png',
  './assets/ic/cheese.png',
  './assets/ic/coffee.png',
  './assets/ic/crystal.png',
  './assets/ic/fall.png',
  './assets/ic/fish.png',
  './assets/ic/gem.png',
  './assets/ic/gift.png',
  './assets/ic/goldbar.png',
  './assets/ic/hammer.png',
  './assets/ic/heart.png',
  './assets/ic/junimo.png',
  './assets/ic/keg.png',
  './assets/ic/leek.png',
  './assets/ic/magnifier.png',
  './assets/ic/ore.png',
  './assets/ic/parsnip.png',
  './assets/ic/pickaxe.png',
  './assets/ic/pot.png',
  './assets/ic/potato.png',
  './assets/ic/rod.png',
  './assets/ic/scythe.png',
  './assets/ic/seeds.png',
  './assets/ic/spring.png',
  './assets/ic/star-silver.png',
  './assets/ic/star.png',
  './assets/ic/stone.png',
  './assets/ic/summer.png',
  './assets/ic/tab-today.png',
  './assets/ic/watering.png',
  './assets/ic/winter.png',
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
