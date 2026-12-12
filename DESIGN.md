# DESIGN.md — Kelola Uang

## Brief
- Subjek: Kelola Uang, aplikasi catat keuangan pribadi (satu file HTML, data di localStorage).
- Audiens: orang Indonesia yang ingin mencatat uang tanpa merasa dihakimi aplikasinya.
- Tugas: mencatat pemasukan/pengeluaran harian dengan senang, saldo selalu terlihat.
- Bahasa: Indonesia. Aset: tidak ada; semua UI prosedural/typografis.
- Fungsi existing (form, dialog, validasi, filter, tabel responsif) dipertahankan.

## Design Read
Personal finance tool untuk pengguna Indonesia, bahasa visual "cetakan buku tabungan",
dial ENERGY 2 / RHYTHM 2 / MOTION 2.

## Concept Card
- Idea: Kelola Uang adalah buku tabungan digital; setiap transaksi tercetak ke baris
  buku, dan saldo Anda adalah satu angka besar hasil cetakan di atas halaman.
- Metaphor: buku tabungan bank, mesin cetak dot-matrix, stempel kantor pos.
- Signature: saldo raksasa yang bergulir per-digit seperti odometer kertas saat
  berubah, dan baris transaksi baru yang "tercetak" masuk ke riwayat.
- Emotion: puas dan lega, seperti melihat buku tabungan terisi.
- Motion verb: "tercetak" (settle like print): cepat masuk, menetap tanpa memantul.
- Screenshot: saldo besar dengan angka tabular di atas baris buku bergaris.

## Palette (peran, bukan dekorasi)
- ground   #FBF4E4  kertas buku tabungan (hangat, bukan krem generik #F4F1EA)
- card     #FFFDF5  kartu kertas lebih terang
- ink      #33261A  tinta cetak coklat tua
- muted    #75593F  tinta pudar untuk teks sekunder (AA di ground)
- line     #E9D7B4  garis buku (hairline)
- accent   #B45309  stempel amber, hanya untuk fokus (tombol utama, label kecil)
- masuk    #157F4A  hijau buku besar (pemasukan)
- keluar   #B3402A  merah bata hangat (pengeluaran)
Alasan: palet diambil dari dunia konsep (kertas buku, tinta cetak, hijau buku besar,
stempel), bukan dari tren. Gelap: kertas diganti kayu gelap #221A10, tinta jadi gading.

## Type
- Text/UI: Plus Jakarta Sans (Google). Alasan: rancangan Tokotype untuk Jakarta,
  wajah huruf Indonesia untuk produk Indonesia; ramah tapi tegas.
- Display/angka besar: Bricolage Grotesque (Google), optical size. Alasan: grotesk
  ekspresif dengan karakter "cetakan", bukan pilihan refleks (bukan Inter/Fraunces).
- Angka: tabular; digit penggulung diberi lebar tetap (0.62em) agar tidak goyang.
- Skala fluid: saldo clamp(2.6rem, 1rem + 9vw, 7rem); judul seksi 1.35rem; body 1rem.

## Grid & rhythm
- Kolom tunggal max 1080px; konten tabel max 720px agar baris mudah dibaca.
- Rhythm bervariasi: poster saldo (tanpa kartu) → panel buku bergaris → ringkasan
  kategori; tidak ada tiga kartu identik (saldo jadi fokus, masuk/keluar jadi catatan).

## Shape & motion
- Radius: kartu 16px, tombol 10px, badge stempel 4px (sengaja bervariasi, bukan pill).
- Verb "tercetak": ease expo-out, durasi 0.45-0.6s; dialog naik dari bawah seperti
  lembar dimasukkan; baris baru clip-path settle; hover tombol = isi menggenang.
- Idle: halaman TENANG saat diam (keputusan tertulis): ini app utilitas; kehidupan
  datang dari hover, signature penggulung saldo, dan umpan balik simpan.
- Reduced motion: semua motion nonaktif, konten utuh, angka langsung tampil.

## Keputusan lain
- Favicon: koin emas SVG inline (data URI).
- OG image dirender dari halaman 1200x630.
- Copy tanpa em dash, tanpa buzzword; sapaan membumi ("Duit masuk", "Nicenice").
