# Kelola Uang

Buku tabungan digital untuk mencatat pemasukan dan pengeluaran, mengatur anggaran, dan memantau tujuan tabungan. Semua data tersimpan di browser Anda, tanpa akun dan tanpa server aplikasi.

## Halaman
- `/` (`index.html`): halaman depan dan demo buku tabungan yang bisa dicoba.
- `/aplikasi.html`: aplikasi catat transaksi, anggaran, tujuan tabungan, aset, utang, dan CSV.
- `/privasi.html`: kebijakan privasi.
- `/syarat.html`: ketentuan layanan.
- `og.html` + `og.png`: sumber dan hasil gambar berbagi (Open Graph).
- `icon.html` + `icon-192.png` + `icon-512.png`: sumber dan hasil ikon PWA.
- `DESIGN.md`: catatan arah desain.

## Fitur aplikasi
- Catat, ubah, dan hapus transaksi pemasukan atau pengeluaran.
- Saldo besar dengan digit yang bergulir dan ringkasan masuk/keluar bulan ini.
- Grafik aliran saldo dan tren enam bulan.
- Anggaran per kategori dengan penanda lewat anggaran.
- Tujuan tabungan dengan progres, sisa nominal, dan saran setoran bulanan.
- Aset, utang, kekayaan bersih, dan skor kesehatan finansial.
- Unduh transaksi terfilter sebagai CSV ber-BOM (pemisah titik koma, siap Excel).
- Filter bulan, jenis, dan pencarian keterangan dengan pembaruan otomatis.
- Mode gelap otomatis mengikuti sistem, PWA, dan service worker untuk akses offline.

## Teknologi
HTML, CSS, dan JavaScript vanilla tanpa dependensi dan tanpa langkah build. Font Plus Jakarta Sans dan IBM Plex Mono disajikan sendiri dari folder `fonts/` sebagai berkas WOFF2.

## Privasi
Semua data tersimpan di `localStorage` browser Anda sendiri. Tidak ada data yang dikirim ke server mana pun.

## Menjalankan secara lokal
Sajikan folder ini dengan server statis, misalnya:
```bash
python -m http.server 4173
```
Lalu buka `http://127.0.0.1:4173/`.

## Deploy
Situs ini dideploy ke Vercel sebagai situs statis. `vercel.json` mengatur cache aset dan header keamanan; `.vercelignore` mengecualikan berkas kerja dari deploy.
