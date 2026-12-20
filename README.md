# Kelola Uang

Buku tabungan digital untuk mencatat pemasukan dan pengeluaran, mengatur anggaran, dan memantau tujuan tabungan — semuanya tersimpan di browser Anda sendiri, tanpa akun dan tanpa server aplikasi.

Situs live: https://kelola-uang-eta.vercel.app

![Gambar berbagi Kelola Uang](public/og.png)

## Fitur

- Catat, ubah, dan hapus transaksi pemasukan atau pengeluaran.
- Saldo besar dengan digit yang bergulir, plus ringkasan masuk dan keluar bulan ini.
- Grafik aliran saldo dan tren enam bulan terakhir.
- Anggaran per kategori dengan penanda saat mulai lewat anggaran.
- Tujuan tabungan dengan progres, sisa nominal, dan saran setoran bulanan.
- Aset, utang, kekayaan bersih, dan skor kesehatan finansial.
- Unduh transaksi terfilter sebagai CSV ber-BOM (pemisah titik koma, langsung rapi di Excel).
- Filter bulan, jenis transaksi, dan pencarian keterangan dengan pembaruan otomatis.
- Mode gelap mengikuti pengaturan sistem, bisa dipasang sebagai PWA, dan tetap terbuka lewat internet mati.

## Teknologi

React 19 dan Next.js 16 (App Router) dengan TypeScript. Tampilan memakai CSS murni tanpa framework, mengikuti palet dan komponen yang didokumentasikan di `DESIGN.md`. Font Plus Jakarta Sans dan IBM Plex Mono di-host sendiri sebagai berkas WOFF2, bukan dimuat dari CDN.

Situs bisa dipasang sebagai PWA dengan service worker sederhana untuk akses offline. Tidak ada backend dan tidak ada database: seluruh data aplikasi tersimpan di `localStorage` browser.

## Struktur proyek

- `src/app` — halaman dan route (App Router); beranda ada di `page.tsx`.
- `src/components` — komponen kecil yang dipakai lintas halaman.
- `src/app/aplikasi/logic` — logika aplikasi: perhitungan saldo, anggaran, skor kesehatan finansial, dan penyusunan CSV.

## Menjalankan secara lokal

```bash
npm install && npm run dev
```

Lalu buka http://localhost:3000.

## Build produksi

```bash
npm run build
```

## Privasi

Tidak ada akun, tidak ada iklan, dan tidak ada pelacak. Transaksi, anggaran, tujuan, aset, dan utang Anda hanya ada di `localStorage` perangkat ini dan tidak pernah dikirim ke server mana pun. Mencadangkan data cukup lewat tombol Unduh CSV di aplikasi.

## Lisensi

MIT — lihat [LICENSE](LICENSE).
