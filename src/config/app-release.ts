/* Satu tempat untuk data rilis aplikasi Android (APK) Kelola Uang.
 *
 * Isi file ini melalui tautan Pasang Aplikasi di footer halaman /aplikasi:
 * - apkUrl terisi  : footer menampilkan unduhan langsung dari GitHub Releases.
 * - apkUrl kosong  : footer memakai perilaku lama (prompt PWA bila tersedia,
 *                    kalau tidak, dialog Panduan Instal), sampai APK dirilis.
 *
 * Setiap perubahan di sini hanya butuh deploy ulang, tidak ada perubahan kode
 * di tempat lain. */

// Silakan edit bagian ini setelah rilis dipublikasikan di GitHub Releases.
export const version = "1.0.0";

// Ukuran file untuk keterangan alat bantu (dibacakan pembaca layar ditampilkan
// di tooltip). Sesuaikan setelah berkas diunggah.
export const fileSize = "±5 MB";

// Boleh dikosongkan; keterangan alat bantu melewatkan bagian yang kosong.
export const updatedAt = "";

/* ---------------------------------------------------------------------------
   apkUrl HARUS tautan unduhan LANGSUNG ke berkas .apk, bukan halaman rilis.

   Bentuk yang benar:
     "https://github.com/puntoalwan/kelola-uang/releases/download/v1.0.0/kelola-uang-1.0.0.apk"
   (v1.0.0 = tag rilis, kelola-uang-1.0.0.apk = nama berkas persis seperti
   yang diunggah di rilis tersebut)

   Yang TIDAK dipakai di sini:
     "https://github.com/puntoalwan/kelola-uang/releases"          (halaman daftar)
     "https://github.com/puntoalwan/kelola-uang/releases/latest"   (halaman rilis)

   Cara mengambilnya: buka rilis di halaman GitHub, klik kanan nama berkas .apk,
   lalu Salin Alamat Tautan (Copy link address). Tautan itu biasanya
   berbentuk releases/download/<tag>/<nama-berkas>.apk atau
   objects.githubusercontent.com/<...>. Tempel di antara tanda kutip di bawah.
   Tautan wajib https://; selain itu footer tidak akan memakainya. */
export const apkUrl = "";
