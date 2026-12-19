var V = 'kelola-uang-v2';
var ASET_INTI = [
  '/',
  '/index.html',
  '/aplikasi.html',
  '/404.html',
  '/privasi.html',
  '/syarat.html',
  '/manifest.json',
  '/icon-192.png',
  '/icon-512.png',
  '/fonts/plus-jakarta-sans-400-700-latin.153fc85b.woff2',
  '/fonts/ibm-plex-mono-400-latin.7ced5342.woff2',
  '/fonts/ibm-plex-mono-500-latin.6e618344.woff2',
  '/fonts/ibm-plex-mono-600-latin.cecb8f0b.woff2'
];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(V).then(function (cache) { return cache.addAll(ASET_INTI); }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== V; }).map(function (k) {
        return caches.delete(k);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  /* Dokumen: jaringan dulu supaya HTML tidak basi, cache hanya untuk fallback offline. */
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then(function (res) {
        if (res && res.ok) {
          var salinan = res.clone();
          caches.open(V).then(function (c) { c.put(req, salinan); });
        }
        return res;
      }).catch(function () {
        return caches.match(req).then(function (ada) {
          return ada || caches.match('/index.html');
        });
      })
    );
    return;
  }

  var permanen = url.pathname.indexOf('/fonts/') === 0 || /\.(png|ico)$/.test(url.pathname);
  e.respondWith(
    caches.open(V).then(function (cache) {
      return cache.match(req).then(function (tersimpan) {
        if (tersimpan && permanen) return tersimpan;
        var jaringan = fetch(req).then(function (res) {
          if (res && res.ok) cache.put(req, res.clone());
          return res;
        }).catch(function () { return tersimpan || Response.error(); });
        return jaringan;
      });
    })
  );
});
