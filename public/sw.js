// sw.js — سرویس‌ورکر آوا: کش آفلاین پوسته‌ی برنامه (نسخه‌گذاری‌شده)
const CACHE = 'avaa-shell-v1.0.2';
const CORE = [
  './',
  './index.html',
  './css/styles.css',
  './js/app.js',
  './js/cloud.js',
  './js/db.js',
  './js/ui.js',
  './js/tts.js',
  './js/exporter.js',
  './js/ai/engine.js',
  './js/ai/offline.js',
  './js/ai/webllm.js',
  './assets/fonts/Vazirmatn-Regular.woff2',
  './assets/fonts/Vazirmatn-Medium.woff2',
  './assets/fonts/Vazirmatn-Bold.woff2',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/maskable-192.png',
  './icons/maskable-512.png',
  './manifest.webmanifest',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  // CDN (WebLLM و مدلی‌ها) فقط شبکه؛ کش مدل خود web-llm انجام می‌شود
  if (url.origin !== location.origin) return;
  if (e.request.method !== 'GET') return;
  // پاسخ‌های زندهٔ API هرگز کش نمی‌شوند
  if (url.pathname.startsWith('/api/')) return;
  // پوسته: کش اول، شبکه در نبودِ کش
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then(hit =>
      hit || fetch(e.request).then(res => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(e.request, copy));
        }
        return res;
      }).catch(() => caches.match('./index.html'))
    )
  );
});
