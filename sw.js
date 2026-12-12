var V = 'kelola-uang-v1';
self.addEventListener('install', function (e) { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET' || e.request.url.indexOf(self.location.origin) !== 0) return;
  e.respondWith(
    caches.open(V).then(function (cache) {
      return cache.match(e.request).then(function (tersimpan) {
        var jaringan = fetch(e.request).then(function (res) {
          if (res && res.ok) cache.put(e.request, res.clone());
          return res;
        }).catch(function () { return tersimpan; });
        return tersimpan || jaringan;
      });
    })
  );
});
