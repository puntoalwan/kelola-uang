# DESIGN.md — Kelola Uang

## Brief
- Subjek: Kelola Uang, aplikasi catat keuangan pribadi (HTML statis, data di localStorage).
- Audiens: orang Indonesia yang ingin mencatat uang dengan rasa percaya, bukan rasa seni.
- Arah dari pemilik (revisi): tampilan kerajinan hangat (krem/amber) "kurang cocok
  kalo soal keuangan". Yang diminta: rasa keuangan sungguhan, presisi dan tepercaya.
- Fungsi existing dipertahankan penuh.

## Sumber sistem (ui-ux-pro-max, --design-system, tersimpan di design-system/kelola-uang/)
- Pattern: Product Demo + Features. Style hasil pencarian: Glassmorphism (DITOLAK
  sebagai gaya utama; dipakai hanya pada header sticky sebagai satu-satunya aksen blur,
  alas R-10 antislop).
- Warna dasar DB: trust blue #1E40AF + profit green #059669, hindari putih murni.
- Tipografi DB: Lexend (display, dirancang untuk kecepatan membaca) + Source Sans 3
  (teks). Keduanya Google Fonts.

## Concept Card (revisi)
- Idea: aplikasi terasa seperti buku besar bank yang rapi; kepercayaan lahir dari
  keteraturan: angka selalu tabular, garis selalu lurus, tidak ada hiasan tanpa data.
- Metaphor: neraca / buku besar perbankan modern.
- Signature: saldo raksasa tetap menggulir per-digit (odometer), kini dengan tinta
  navy di atas kertas dingin.
- Emotion: tenang, yakin, terkendali.
- Motion verb: "menutup rapi" (snap tanpa memantul, expo-out pendek).
- Screenshot: saldo navy besar di atas panel putih bersih dengan garis tipis biru.

## Palette (terang; gelap mengikuti DB #0F172A)
- ground    #F4F7FA  kertas dingin (bukan putih murni, sesuai catatan DB)
- card      #FFFFFF  panel
- ink       #0F1B2D  navy tinta
- muted     #51607A  teks sekunder (AA di ground)
- line      #DEE5ED  garis tabel
- primary   #1E40AF  biru kepercayaan (fokus, tautan, label struktur)
- accent    #0A7A50  hijau laba (CTA, koin brand, bar kategori, Rp)
- masuk     #0A7A50  hijau
- keluar    #C03A2B  merah bata
- Alasan: biru = kepercayaan finansial (DB), hijau = uang/laba (DB); satu aksen
  (hijau) untuk semua aksi uang, biru untuk struktur. Tidak ada amber/emas lagi.

## Type
- Display & angka: Lexend 600-800. Alasan: DB merekomendasikannya untuk finance;
  dirancang untuk keterbacaan cepat; bersih tanpa karakter "kerajinan".
- Teks/UI: Source Sans 3 400-700.
- Digit penggulung tetap ber-lebar-tetap (0.6em) agar odometer tidak goyang.

## Shape & motion
- Radius mengecil (presisi): kartu 10px, tombol 8px, stempel 4px.
- Shadow jauh lebih redam (elevasi halus, bukan kartu melayang).
- Verb "menutup rapi": hover tombol tetap flood (isi navy menggenang di atas hijau),
  durasi 0.35s, tanpa overshoot.
- Idle: halaman tenang saat diam (keputusan tertulis; app utilitas).
- Reduced motion: semua motion nonaktif, konten utuh.

## Keputusan lain
- Header sticky memakai blur (satu-satunya glass, alas: memisahkan diri dari
  konten yang digulir di bawahnya).
- Dark mode dari palet DB (#0F172A / #192134 / #3B82F6 / #34D399), mengikuti sistem.
- Copy dan struktur halaman dipertahankan; hanya arah visual yang diganti.

## Revisi: Material You (M3) + navigasi ganda
- Arah baru dari pemilik: tampilan Material You, navigasi bottom tab bar di mobile dan floating pill di non-mobile.
- Sumber warna: skema tonal M3 dengan seed hijau laba. Primary light #146C4B, primary-container
  #CDE8D8, surface #F6FAF6, surface-container #EDF3ED, on-surface #191C1B, outline #717974.
  Dark: surface #0F1512, container #1B211D, primary #8CD5AE.
- Tipografi: Roboto (display 900 untuk saldo, label 500) menggantikan Lexend/Source Sans 3.
- Bentuk: kartu 28px, tombol pill 999px, input outlined 12px. Elevasi lewat tonal, bukan border/shadow.
- State layer M3: overlay currentColor 8% hover, 12% pressed.
- Navigasi: SATU pohon <nav> (aria-label "Navigasi utama") berisi tiga tautan hash
  (#ringkasan, #transaksi, #anggaran). >=720px menjadi pill mengambang di bawah tengah;
  <720px menjadi bottom tab bar dengan indikator aktif. Tautan asli + history.pushState,
  aria-current="page", fokus pindah ke judul tampilan (tabindex -1).
- Tiga tampilan memisahkan konten (Ringkasan / Transaksi / Anggaran) alih-alih satu halaman panjang.
- Dekorasi lama dihapus: titik-titik pemimpin, pemisah dashed, garis bergaris bawah pada
  tombol teks (diganti text button M3).
- Ruang aman bar tetap: main padding 7rem, footer 8rem, scroll-padding-block-end,
  env(safe-area-inset-bottom) untuk perangkat berponi.
- Idle: tetap tenang saat diam (keputusan tertulis); hidup dari odometer, grafik, state layer.
