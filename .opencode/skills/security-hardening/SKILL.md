---
name: security-hardening
description: Standar wajib keamanan produksi untuk aplikasi finansial publik (Next.js, TypeScript, Supabase, Vercel). Gunakan setiap kali membuat/mengubah API route, autentikasi, query database, form input, impor/ekspor data, header keamanan, atau konfigurasi CSP.
---

# Security Hardening Checklist (Kelola Uang)

Setiap perubahan kode harus memenuhi aturan berikut tanpa kompromi:

## 1. Autentikasi, Sesi & Isolasi Data (Supabase)
- Zero Trust di Frontend: Jangan pernah mengandalkan filter `user_id` hanya dari klien. Pastikan setiap tabel data keuangan (transaksi, akun, anggaran, tujuan, aset) memakai Row Level Security (RLS) dengan kebijakan `auth.uid() = user_id` untuk `SELECT`, `INSERT`, `UPDATE`, dan `DELETE`.
- Wajib Verifikasi Sesi di Server: Semua API route yang memproses data atau memakai kuota eksternal (termasuk `/api/ekstrak`) wajib memvalidasi sesi/JWT Supabase di sisi server dan menolak request tak terautentikasi dengan HTTP `401`.
- Bersihkan Sisa Data saat Logout: Pastikan proses logout menghapus seluruh cache lokal sensitif (`localStorage`, `sessionStorage`, dan state memori) agar aman dipakai di perangkat bersama.

## 2. Validasi Input & Pencegahan Injeksi
- Validasi semua input dari klien dan body API menggunakan skema ketat (tipe data, rentang angka nominal positif/wajar, batas panjang string, format tanggal).
- Jangan gunakan `dangerouslySetInnerHTML`, `eval()`, `new Function()`, atau konstruksi HTML/SQL dari string mentah.
- Untuk fitur impor file (JSON/CSV), batasi ukuran file (`file.size`), jumlah baris maksimum, serta sanitasi isi field sebelum disimpan/dirender.

## 3. Security Headers & CSP Ketat
- Terapkan CSP berbasis `nonce` lewat `proxy.ts` (hindari `'unsafe-inline'` pada `script-src` untuk produksi publik).
- Pastikan header berikut aktif dan tidak longgar:
  - `X-Content-Type-Options: nosniff`
  - `X-Frame-Options: DENY` (atau `frame-ancestors 'none'` di CSP)
  - `Referrer-Policy: strict-origin-when-cross-origin`
  - `Cross-Origin-Opener-Policy: same-origin`
  - `Permissions-Policy`: kunci kamera, geolokasi, dll., sisakan hanya `microphone=(self)` jika fitur suara aktif.

## 4. Proteksi API & Secrets
- Jangan pernah membocorkan secret/service role key ke variabel `NEXT_PUBLIC_*` atau bundle klien.
- Terapkan batas ukuran body, validasi `Origin`, dan rate limiting (utamakan store persisten seperti Redis/Upstash untuk produksi publik karena rate limit in-memory di serverless Vercel bisa ter-reset).
- Jangan menampilkan detail error internal/stack trace ke respons API produksi; kembalikan pesan error umum yang aman.

## 5. Verifikasi Sebelum Selesai
- Setiap perubahan keamanan wajib disertai uji regresi fungsi utama (login, catat transaksi, suara, tema, PWA).
- Selalu laporkan secara jujur celah yang masih terbuka atau bagian yang belum bisa diuji di perangkat nyata.
