# Kelola Uang

Website pengelola keuangan pribadi yang hangat dan menyenangkan — catat pemasukan & pengeluaran, lihat saldo, dan pantau kebiasaan belanja Anda.

## Struktur
- `/` (index.html): halaman landing perkenalan produk
- `/aplikasi.html`: aplikasi buku tabungan digitalnya
- `og.html` + `og.png`: gambar berbagi (Open Graph)
- `DESIGN.md`: arah desain (konsep buku tabungan)

## Fitur aplikasi
- Catat, ubah, dan hapus transaksi (pemasukan / pengeluaran)
- Saldo besar yang bergulir per-digit di halaman depan
- Target tabungan dengan progres persen dan bar hijau
- Unduh transaksi terfilter sebagai CSV (pemisah titik koma, siap Excel)
- Rincian pengeluaran per kategori dengan bar visual
- Filter berdasarkan bulan, jenis, dan pencarian keterangan
- Mode gelap otomatis mengikuti sistem
- Tema: buku tabungan (kertas hangat, tinta coklat, stempel amber)

## Teknologi
Satu file `index.html` mandiri — HTML, CSS, dan JavaScript vanilla tanpa dependensi.

## Privasi
Semua data tersimpan di `localStorage` browser Anda sendiri. Tidak ada data yang dikirim ke server mana pun.

## Menjalankan secara lokal
Buka `index.html` langsung di browser, atau:
```bash
npx serve .
```

## Deploy
Situs ini dideploy ke Vercel sebagai situs statis.
