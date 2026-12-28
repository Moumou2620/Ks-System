// KS System Service Worker — basal offline cache.
// VIGTIG: Bump CACHE_VERSION ved hver release for at tvinge ny cache.
const CACHE_VERSION = 'ks-v10';
const STATIC_CACHE = `${CACHE_VERSION}-static`;
const RUNTIME_CACHE = `${CACHE_VERSION}-runtime`;

// Filer der altid skal være tilgængelige offline (app shell).
const APP_SHELL = [
  './',
  './index.html',
  './manifest.json',
  './css/styles.css',
  './js/config.js',
  './js/utils.js',
  './js/state.js',
  './js/access.js',
  './js/auth.js',
  './js/dashboard.js',
  './js/projects.js',
  './js/drawing.js',
  './js/markers.js',
  './js/chat.js',
  './js/report.js',
  './js/admin.js',
  './js/invite.js',
  './js/account.js',
  './js/push.js',
  './js/app.js',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png'
];

// CDN-ressourcer vi gerne vil cache når de er hentet (runtime cache).
const RUNTIME_HOSTS = [
  'cdn.jsdelivr.net',
  'cdnjs.cloudflare.com',
  'fonts.googleapis.com',
  'fonts.gstatic.com'
];

self.addEventListener('install', event => {
  event.waitUntil(
    // 'reload' springer browserens egen kopi over, så en ny version aldrig gemmer gamle filer
    caches.open(STATIC_CACHE)
      .then(cache => cache.addAll(APP_SHELL.map(u => new Request(u, { cache: 'reload' }))).catch(err => {
        console.warn('SW: addAll partial failure:', err);
      }))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys
        .filter(k => !k.startsWith(CACHE_VERSION))
        .map(k => caches.delete(k))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // Supabase API-kald — gå altid direkte til netværket (vi cacher ikke data)
  if (url.hostname.endsWith('.supabase.co')) return;

  // App shell: cache-first
  if (APP_SHELL.some(path => url.pathname.endsWith(path.replace('./', '/')))) {
    event.respondWith(
      caches.match(req).then(cached => cached || fetch(req).then(res => {
        const copy = res.clone();
        caches.open(STATIC_CACHE).then(c => c.put(req, copy));
        return res;
      }).catch(() => caches.match('./index.html')))
    );
    return;
  }

  // CDN-ressourcer: stale-while-revalidate
  if (RUNTIME_HOSTS.some(h => url.hostname.endsWith(h))) {
    event.respondWith(
      caches.open(RUNTIME_CACHE).then(cache =>
        cache.match(req).then(cached => {
          const fetched = fetch(req).then(res => {
            if (res.ok) cache.put(req, res.clone());
            return res;
          }).catch(() => cached);
          return cached || fetched;
        })
      )
    );
    return;
  }

  // Alt andet: network-first, fall back til cache
  event.respondWith(
    fetch(req).catch(() => caches.match(req))
  );
});

// ── PUSH ──
self.addEventListener('push', event => {
  let d = {};
  try { d = event.data.json(); } catch (e) {}
  // Der skal altid vises noget, ellers lukker iPhone for notifikationer
  event.waitUntil(self.registration.showNotification(d.titel || 'KS System', {
    body: d.tekst || 'Du har fået en ny besked',
    icon: './icons/icon-192.png',
    tag: d.besked,
    data: { type: d.type, id: d.id }
  }));
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  const chat = event.notification.data || {};
  event.waitUntil((async () => {
    const vinduer = await self.clients.matchAll({ type: 'window' });
    if (vinduer.length) {
      const v = vinduer.find(w => w.focused) || vinduer[0];
      v.postMessage({ chat });
      return v.focus();
    }
    return self.clients.openWindow('./index.html' + (chat.id ? `#chat=${chat.type}:${chat.id}` : ''));
  })());
});
