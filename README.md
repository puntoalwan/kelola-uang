# Kelola Uang

Buku tabungan digital untuk mencatat pemasukan dan pengeluaran, mengatur anggaran, dan memantau tujuan tabungan. Data tersimpan di akun Anda dan sinkron antar perangkat.

Situs live: https://kelola-uang-eta.vercel.app

![Gambar berbagi Kelola Uang](public/og.png)

## Fitur

- Catat, ubah, dan hapus transaksi pemasukan atau pengeluaran, satu per satu atau beberapa sekaligus lewat centang baris.
- Saldo besar dengan digit yang bergulir, plus ringkasan masuk dan keluar bulan ini.
- Grafik aliran saldo dan tren enam bulan terakhir.
- Anggaran per kategori dengan penanda saat mulai lewat anggaran.
- Tujuan tabungan dengan progres, sisa nominal, dan saran setoran bulanan.
- Aset, utang, kekayaan bersih, dan skor kesehatan finansial.
- Unduh transaksi terfilter sebagai CSV ber-BOM (pemisah titik koma, langsung rapi di Excel).
- Filter bulan, jenis transaksi, dan pencarian keterangan dengan pembaruan otomatis.
- Akun email + password, verifikasi email dan reset password memakai kode OTP 6 digit yang dimasukkan lewat kotak per digit.
- Data keuangan tersimpan di database Supabase per pengguna (Row Level Security) dan sinkron antar perangkat; data lokal di browser otomatis dimigrasikan saat login pertama.
- Mode gelap mengikuti pengaturan sistem atau tombol di header, tersimpan otomatis.

## Teknologi

React 19 dan Next.js 16 (App Router) dengan TypeScript. Tampilan memakai CSS murni tanpa framework, mengikuti palet dan komponen yang didokumentasikan di `DESIGN.md`. Tipografi memakai Plus Jakarta Sans untuk antarmuka dan IBM Plex Mono untuk angka keuangan, dimuat lewat `next/font/google` (diunduh saat build lalu di-host sendiri, bobot 400–700).

Situs bisa dipasang sebagai PWA dengan service worker sederhana. Autentikasi dan database memakai Supabase (`@supabase/supabase-js`): tabel `user_data` menyimpan satu paket JSON per pengguna dengan RLS `auth.uid() = user_id`. Browser tetap menyimpan salinan di `localStorage` untuk akses offline saat koneksi terputus dan sinkron saat aplikasi dipakai.

## Struktur proyek

- `src/app`: halaman dan route (App Router); beranda ada di `page.tsx`.
- `src/components`: komponen kecil yang dipakai lintas halaman.
- `src/app/aplikasi/logic`: logika aplikasi untuk perhitungan saldo, anggaran, skor kesehatan finansial, penyusunan CSV, dan sinkronisasi Supabase.
- `src/app/aplikasi/auth-panel.tsx`: formulir masuk, daftar, verifikasi OTP, dan reset password.
- `src/lib/supabase.ts`: klien Supabase browser.
- `supabase/schema.sql`: tabel `user_data` + kebijakan RLS.
- `supabase/email-templates.md`: template email OTP untuk dashboard Supabase.

## Menjalankan secara lokal

Buat `.env.local` berisi:

```env
NEXT_PUBLIC_SUPABASE_URL=https://<project>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<publishable/anon key>
```

Lalu jalankan `supabase/schema.sql` di SQL Editor Supabase dan atur template email OTP sesuai `supabase/email-templates.md`.

Pilih region project Singapore atau Jakarta saat membuat project Supabase. Aplikasi tidak memakai server perantara: browser memanggil REST Supabase langsung, jadi jarak pengguna ke database menentukan latensi sinkronisasi.

```bash
npm install && npm run dev
```

Lalu buka http://localhost:3000.

## Build produksi

```bash
npm run build
```

## Privasi

Tidak ada iklan dan tidak ada pelacak. Email dipakai untuk autentikasi; data keuangan disimpan di akun Anda pada database Supabase dan di-cache di `localStorage` perangkat. Data tidak dijual dan tidak dipakai untuk profil iklan. Mencadangkan data bisa lewat tombol Unduh CSV atau Backup JSON di aplikasi.

## Lisensi

MIT, lihat [LICENSE](LICENSE).
