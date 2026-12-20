# Template email OTP Supabase

Buka **Supabase Dashboard → Authentication → Email Templates**, lalu ubah dua template berikut agar memakai
kode OTP `{{ .Token }}` (bukan tautan konfirmasi). Aplikasi memakai kode OTP 6 digit, jadi pastikan panjang OTP di project Supabase diset 6 digit.

## 1. Confirm signup

**Subject:** `Kode verifikasi Kelola Uang: {{ .Token }}`

**Body (HTML):**

```html
<h2>Verifikasi email Kelola Uang</h2>
<p>Masukkan kode OTP berikut di aplikasi Kelola Uang:</p>
<p style="font-size: 28px; font-weight: 700; letter-spacing: 6px;">{{ .Token }}</p>
<p>Kode ini berlaku selama 1 jam. Jika Anda tidak merasa mendaftar, abaikan email ini.</p>
```

## 2. Reset password

**Subject:** `Kode reset password Kelola Uang: {{ .Token }}`

**Body (HTML):**

```html
<h2>Atur ulang password Kelola Uang</h2>
<p>Masukkan kode OTP berikut untuk mengatur password baru:</p>
<p style="font-size: 28px; font-weight: 700; letter-spacing: 6px;">{{ .Token }}</p>
<p>Kode ini berlaku selama 1 jam. Jika Anda tidak meminta reset password, abaikan email ini.</p>
```

## Pengiriman email (produksi)

Untuk pengujian, pengiriman email bawaan Supabase bisa dipakai bila email tujuan terdaftar sebagai anggota
project. Untuk pengguna publik, atur **Authentication → Emails → SMTP Settings** memakai penyedia SMTP
(misalnya Resend: host `smtp.resend.com`, port `465`, username `resend`, password = API key Resend, sender
dari domain yang sudah diverifikasi).
