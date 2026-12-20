/*
 * Service worker Kelola Uang â€” versi Next.js.
 *
 * Strategi:
 * - Precache halaman inti saat install: /, /aplikasi, /manifest.json.
 * - Halaman navigasi: network-first, cache dipakai sebagai cadangan offline.
 * - Aset /_next/static/* dan /fonts/*: stale-while-revalidate (cache dulu,
 *   perbarui di latar belakang) karena namanya ber-hash dan lama tersimpan.
 * - Route dinamis lain tidak di-cache.
 *
 * Naikkan VERSI saat aset precache berubah agar cache lama terhapus di activate.
 */
const VERSI = "kelola-uang-v4";

const ASET_PRECACHE = [
  "/",
  "/aplikasi",
  "/manifest.webmanifest",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(VERSI)
      .then((cache) => cache.addAll(ASET_PRECACHE))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((kunci) =>
        Promise.all(
          kunci
            .filter((k) => k !== VERSI)
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const permintaan = event.request;
  if (permintaan.method !== "GET") return;

  const url = new URL(permintaan.url);
  if (url.origin !== self.location.origin) return;

  /* Halaman navigasi: jaringan dulu supaya HTML tidak basi.
     Kalau jaringan gagal (offline), jatuh ke cache, lalu ke halaman depan. */
  if (permintaan.mode === "navigate") {
    event.respondWith(
      fetch(permintaan)
        .then((respon) => {
          if (respon && respon.ok) {
            const salinan = respon.clone();
            caches.open(VERSI).then((cache) => cache.put(permintaan, salinan));
          }
          return respon;
        })
        .catch(async () => {
          const tersimpan = await caches.match(permintaan);
          return tersimpan || caches.match("/");
        })
    );
    return;
  }

  /* Aset statis ber-hash: /_next/static/* dan /fonts/*.
     Stale-while-revalidate: jawab dari cache bila ada, sambil memperbarui
     cache dari jaringan di latar belakang. */
  const statis =
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/fonts/");
  if (!statis) return;

  event.respondWith(
    caches.open(VERSI).then((cache) =>
      cache.match(permintaan).then((tersimpan) => {
        const dariJaringan = fetch(permintaan)
          .then((respon) => {
            if (respon && respon.ok) cache.put(permintaan, respon.clone());
            return respon;
          })
          .catch(() => tersimpan || Response.error());
        return tersimpan || dariJaringan;
      })
    )
  );
});
