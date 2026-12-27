# DESIGN.md, Kelola Uang

## Brief
- Subjek: Kelola Uang, aplikasi catat keuangan pribadi (HTML statis, data di localStorage).
- Audiens: orang Indonesia yang ingin mencatat uang dengan rasa percaya, bukan rasa seni.
- Arah dari pemilik (revisi): tampilan kerajinan hangat (krem/amber) "kurang cocok
  kalo soal keuangan". Yang diminta: rasa keuangan sungguhan, presisi dan tepercaya.
- Fungsi existing dipertahankan penuh.

## Sumber sistem (ui-ux-pro-max, --design-system, tersimpan di design-system/kelola-uang/)
- Pattern: Product Demo + Features. Style hasil pencarian: Glassmorphism (DITOLAK;
  header sticky kini solid dengan latar `--ground` dan pemisah bayangan tipis, tanpa blur).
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

## Revisi: tema "Hangat" (arahan pemilik, fintech ramah + krem + animasi)
Pemilik menolak versi Material You karena terasa dingin/umum, lalu memilih: fintech ramah,
warna cerah krem, sederhana dan hangat, dengan animasi agar tidak membosankan.

- Palet: krem #FDEFD9, kartu putih, tinta cokelat hangat #241C14, sage #2F6B4F untuk uang masuk
  dan aksi utama, terakota #B4522F hanya untuk pengeluaran/lewat anggaran, kuning mentari #EFAF3C
  sebagai aksen target. Mode gelap hangat: #191310 / #211913 / #8FD7AE.
- Huruf: Nunito (judul, angka saldo, bobot 900) + Plus Jakarta Sans (teks). Sudut kartu 24px,
  tombol pill, bayangan hangat lembut alih-alih garis.
- Animasi yang dipakai: angka bergulir, garis grafik tergambar, bilah anggaran tumbuh, kartu masuk
  bertahap, indikator nav bergeser, tombol mengecil saat ditekan, koin mengapung halus,
  transisi antar tampilan lewat View Transitions API bila tersedia.
- Semua animasi mati total saat prefers-reduced-motion, isi tetap tampil.
- Skor kontras teks kecil: muted 6,11:1 di krem, 6,5:1 di kartu, hijau 5,92:1, terakota 5,01:1 (AA).

## Revisi palet: ColorHunt FFF9D2 / FFEBCC / BFDDF0 / 8CC0EB
Pemilik menolak palet hijau-krem sebelumnya dan menunjuk palet ColorHunt ini.

- Latar mentega #FFF9D2, permukaan lembut krem persik #FFEBCC, biru muda #BFDDF0 sebagai
  bidang aksen besar, biru langit #8CC0EB sebagai warna aksi dan data.
- Teks tinta hangat #2B2A25 (13,5:1 di mentega), redup #5E5A4F (6,5:1), biru tua #2C6C9E
  untuk tautan dan label uang masuk (5,3:1), terakota #B4553A hanya untuk uang keluar (4,75:1).
- Tidak ada hijau di mana pun. Diperiksa lewat piksel tangkapan layar: sisa piksel kehijauan
  0,16% dan itu hanya pinggiran anti-aliasing huruf, bukan elemen desain.
- Mode gelap: latar #131A20, kartu #182129, biru #8CC0EB, teks #ECF2F7.
- Ilustrasi hero diganti dari raster menjadi SVG buatan sendiri agar setiap isi memakai heks
  palet ini persis, sekaligus bisa dianimasikan: batang grafik naik bertahap, kartu dan koin
  mengapung pelan (dimatikan saat prefers-reduced-motion).

## Revisi: tema "Bersih" (berlaku untuk semua halaman)
- Palet: latar kertas #FBFBF8, permukaan lembut #F1F1EA, kartu #FFFFFF, tinta #0C0C0B,
  teks redup #6B6B63, garis #E3E3DA dan #C7C7BC. Satu aksen lime #C9F24D untuk aksi utama,
  penanda aktif, dan seleksi. Merah #B8391F hanya untuk pengeluaran dan lewat anggaran;
  uang masuk memakai tinta, bukan hijau.
- Mode gelap: latar #0A0A0A, permukaan #171715, kartu #121211, tinta #F5F5EF, redup #9A9A90,
  garis #262624 dan #3C3C39, lime #D0F45E, merah #FF7A5E.
- Huruf: Inter untuk seluruh teks antarmuka, judul, label, tombol, dan angka keuangan
  dengan `font-variant-numeric: tabular-nums`, jadi kolom uang sejajar dan odometer tidak
  goyang. Dimuat lewat `next/font/google` (diunduh saat build lalu di-host sendiri di
  `/_next/static/media/`), `font-display: swap`, tanpa permintaan ke Google Fonts saat
  runtime. (Diganti ke Inter pada revisi audit konsistensi Des 2026.)
- Bentuk: kartu 4px, tombol/input 3px, stempel 2px. Struktur dibentuk jarak, latar lembut
  (`--bg-soft`, `--surface-tipis`), dan judul seksi — bukan garis keliling. Garis hanya untuk
  penanda fokus, pemisah baris pada daftar kekayaan/contoh, dan tabel yang benar-benar tabular.
  Bayangan hanya pada dialog dan bilah navigasi mengambang. Tidak ada gradasi, blur, pola titik,
  atau pemisah titik-titik/dashed.
- Kontras terukur (WCAG AA): tinta/latar 18,88:1; redup/latar 5,18:1; redup/kartu 5,37:1;
  merah/kartu 5,76:1; tinta/lime 15,18:1; redup/latar gelap 6,98:1; merah/kartu gelap 7,32:1.
- Gerak: odometer saldo, garis grafik tergambar, bilah tumbuh, baris baru tercetak, indikator
  navigasi bergeser, View Transitions bila tersedia. Semua berhenti saat prefers-reduced-motion.
- Halaman depan, aplikasi, 404, privasi, syarat, ikon, dan gambar berbagi memakai palet yang sama.

## Revisi: navigasi, sumber dana, dan empty state (Des 2026)
- Navigasi mengambang dikunci `position: fixed` di bawah layar (`z-index: 50`), tautan `white-space: nowrap`
  agar ikon+teks Pill aktif tidak terpotong, dan indikator dipindah ke dalam `<li>` agar HTML valid.
  Layout utama memakai padding bawah 7rem (pb-28) + footer 8/8.5rem, jadi bilah tidak menimpa konten.
- Ringkasan punya filter Periode bulan sendiri (`#ring-bulan`) yang berbagi nilai dengan filter Transaksi.
- Grafik Aliran Saldo saat kosong menampilkan kerangka SVG tipis (grid + garis putus-putus + titik redup)
  dan dua tombol cepat: Catat Transaksi Pertama / Muat contoh data.
- Kesehatan Finansial menampilkan "Data belum lengkap" dan skor `-` bila belum ada catatan pengeluaran
  maupun anggaran; skor tidak lagi tampak tinggi dari data kosong.
- Transaksi punya atribut `akun` (Tunai / Bank / E-Wallet) dan jenis `transfer` (`dari` → `ke`) yang
  tidak menggerakkan saldo, tren, grafik, maupun skor. Kolom Akun ditambahkan di tabel & CSV.
- Filter Transaksi menyediakan Backup JSON (satu paket transaksi, anggaran, tujuan, aset, utang) dan Impor JSON
  dengan validasi ketat; data lama dinormalkan otomatis (akun default Tunai, transfer default Tunai → Bank).
- Empty state Anggaran & Tujuan: ikon garis sederhana + pesan + CTA langsung (Atur Anggaran / Catat Pengeluaran,
  Buat Tujuan Pertama), ruang vertikal seimbang mobile–desktop.

## Revisi: tombol ganti tema di header (Des 2026)
- Palet tidak berubah dari tema "Bersih": terang kertas `#FBFBF8` + tinta `#0C0C0B` + lime `#C9F24D`;
  gelap hitam `#0A0A0A` + tinta `#F5F5EF` + lime `#D0F45E`.
- Token palet kini memakai `light-dark(terang, gelap)` dengan `color-scheme: light dark` di `:root`.
  Tanpa atribut, tampilan mengikuti `prefers-color-scheme`; `data-theme="light|dark"` di `<html>` mengunci
  pilihan manual. Penanda terang/gelap (koin brand, ikon & teks nav aktif, tooltip/toast) memakai token
  `--tanda-bg`, `--tanda-ink`, `--tip-ink` sehingga tidak perlu blok media gelap terpisah.
- Tombol `.btn-tema` (44 px, ikon bulan/matahari) ada di header sticky halaman depan, aplikasi, privasi, dan
  syarat, di samping tombol aksi. Klik bergantian terang ↔ gelap dan menyimpan pilihan di `localStorage`
  kunci `kelola-uang-tema`; label aksesibel mengikuti aksi ("Ganti ke mode gelap/terang").
- Skrip awal kecil di `<body>` root layout memasang `data-theme` dari penyimpanan sebelum halaman dilukis
  agar tidak berkedip; komponen klien juga menyamakan `meta[name="theme-color"]` dengan tema aktif.
- Pada layar ≤420 px (≤360 px untuk halaman legal) jarak dan ukuran teks header dirapatkan agar brand,
  tombol tema, dan CTA tetap muat dalam satu baris; ≤340 px dirapatkan sekali lagi untuk layar 320 px.

## Revisi: akun + sinkronisasi cloud (Des 2026)
- `/aplikasi` kini berpagar login email + password. Tanpa sesi, tampil kartu `.auth-kartu` (masuk, daftar,
  verifikasi OTP signup, lupa password, reset dengan OTP recovery + password baru). Header auth memakai
  brand + tombol tema yang sama; tombol `.btn-stamp` untuk aksi utama, tautan `.btn-link` untuk pindah tahap.
- Supabase Auth untuk akun; tabel `public.user_data` (`user_id uuid` PK, `data jsonb`, `updated_at`) dengan RLS
  `auth.uid() = user_id`. Satu baris per pengguna menyimpan paket `{ transaksi, anggaran, tujuan, aset, utang }`.
  Aplikasi hanya memakai publishable/anon key.
- Saat login pertama tanpa data cloud, isi `localStorage` yang ada otomatis diunggah; saat ada data cloud,
  snapshot cloud menimpa cache lokal. Setiap perubahan lokal (transaksi, anggaran, tujuan, aset, utang)
  di-debounce ~300 ms lalu di-upsert. Saat keluar, perubahan terakhir di-flush dan cache lokal dibersihkan
  agar akun lain di perangkat yang sama tidak mewarisi data. Kunci `kelola-uang-pemilik` menjaga migrasi.
- Halaman aplikasi menampilkan bar akun tipis (email + tombol Keluar) di atas konten; header tetap muat satu
  baris di layar sempit karena tidak menambah tombol di header.
- Teks produk, metadata, manifest, Kebijakan Privasi, dan Ketentuan Layanan diperbarui: data kini tersimpan di
  akun (Supabase) dan sinkron antar perangkat; OTP dikirim lewat email (template `{{ .Token }}`).
- Kartu auth memakai tab tersegmen **Masuk / Daftar** (`.auth-tabs`) di atas judul: indikator `.auth-tabs-thumb`
  bergeser dengan `translate` 0.32s, layar aktif `.auth-layar` masuk dari kanan/kiri dengan animasi 0.34s
  sesuai arah, dan tinggi wadah `.auth-isi` diukur lewat `ResizeObserver` + transisi `block-size` agar
  perpindahan form tidak melonjak. Di layar sentuh, geser horizontal pada isi kartu (≥56 px, di luar input/tombol)
  mengganti tab. Tab mendukung keyboard panah kiri/kanan dan `role="tab"`/`tabpanel`; animasi ikut berhenti
  pada `prefers-reduced-motion`.
- Akun baru/kosong kini mulai dari saldo Rp0 tanpa transaksi contoh otomatis (`load()` tidak lagi memanggil
  `isiContoh()`); data contoh hanya dimuat lewat tombol "Muat contoh data" di grafik kosong. Saat sinkron,
  snapshot cloud/lokal yang isinya persis data contoh bawaan (7 transaksi contoh, anggaran/tujuan/aset/utang
  kosong) dianggap belum pernah diisi pengguna lalu dinolkan, sehingga akun lama yang belum mengisi ikut bersih.

## Revisi: kartu Kesehatan Finansial gaya bento editorial (Des 2026)
- Kartu `.kesehatan` kini berupa bento asimetris 2 kolom di desktop (hero skor 1/3 + grid metrik 2/3) dan
  satu kolom di layar sempit. Header hanya memuat judul dan pill status (`.sehat-status` dengan `data-status`
  `baik`/`cukup`/`perhatian`/`rapuh`/`kosong`); kalimat pengantar yang dulu terduplikasi dihapus.
- Hero skor (`.sehat-hero`): angka besar `62` + `/ 100`, lalu meter 20 garis vertikal (`.sehat-tik-garis`)
  yang menyala proporsional dengan skor; tanpa donut/gauge melingkar. Latar `var(--bg-soft)` dengan border
  1px, angka memakai `var(--f-num)` dan `tabular-nums`.
- Empat sub-kartu metrik (Dana Darurat, Beban Cicilan, Sisa Uang Bulan Ini, Disiplin Anggaran) memakai border
  1px + latar kontras tipis, angka `nilai/25` di pojok kanan atas, label singkat di bawah, dan titik status
  (`--ok`, `--warn`, `--red`) yang mengikuti `light-dark()` tema. Kartu Dana Darurat dan Disiplin Anggaran
  memakai tombol overlay `.sehat-kartu-pilih` (satu-satunya area klik) untuk pindah ke tab Tujuan/Anggaran.
- Footer kartu (`.sehat-kaki`) adalah callout bar: teks saran di kiri, tombol `.btn-stamp` di kanan yang
  menyesuaikan konteks (Atur Dana Darurat → Tujuan, Atur/Pilih Anggaran → Anggaran, Atur Aset → Kekayaan,
  Catat Pengeluaran → buka form transaksi). Teks tetap tabular dan animasi menghormati `prefers-reduced-motion`.

## Revisi: nama pengguna, sapaan personal, Potret Bulan Ini, ringkasan anggaran/tujuan (Des 2026)
- Form Daftar menambah isian wajib "Nama panggilan" (maks. 30 karakter, `autoComplete="nickname"`) yang dikirim
  sebagai metadata Supabase (`options.data.nama`). Bar akun menampilkan "Halo, {nama}" dan tombol "Ubah Nama"
  (atau "Isi Nama" untuk akun lama tanpa nama) yang membuka dialog native `#dialog-nama`; penyimpanan memakai
  `supabase.auth.updateUser({ data: { nama } })` lalu memperbarui tampilan tanpa reload.
- Banner sapaan `.sapa` di puncak tab Ringkasan: kotak inisial `.sapa-awal` (latar `--tanda-bg`), waktu + tanggal
  panjang, judul "Halo, {nama}!", dan kalimat konteks yang dihitung ulang dari data (lewat anggaran, keluar hari
  ini, sisa bulan, atau belum ada catatan). Aksi: tombol utama `+ Catat Pengeluaran` (membuka form transaksi)
  dan tautan "Ubah/Isi nama". Di ≤640 px aksi turun menjadi baris penuh. Palet, tipografi, garis 1px, dan sudut
  4px/3px tetap sama; tanpa gradien atau bayangan.
- Panel `.wawasan` "Potret Bulan Ini" di bawah hero: grid 4 metrik (Total pengeluaran, Rata-rata per hari,
  Proyeksi akhir bulan, Kategori terbesar) yang menjadi 2×2 di ≤860 px, ditambah grafik ritme 14 hari
  `.wawasan-batang` (batang `--h` dari tinggi maksimum; hari tanpa pengeluaran tetap garis dasar 2px; batang
  hari ini memakai lime dengan garis tinta). Mematuhi `prefers-reduced-motion`.
- Ringkasan di dalam panel Anggaran (`.anggaran-ringkas`: total, terpakai, sisa/lewat, bar 6px) dan panel Tujuan
  (`.tujuan-ringkas`: terkumpul dari target, persen, bar, jumlah tujuan tercapai). Keduanya memakai komponen
  `.ringkas` yang sama (latar `--bg-soft`, border 1px) dan tersembunyi sampai ada data.
- Tabel transaksi mendapat aksi "Salin" di samping "Ubah"/"Hapus"; dialog berjudul "Salin Transaksi" mengisi
  ulang formulir dengan tanggal hari ini agar catatan berulang lebih cepat dibuat.

## Revisi: tombol mata + meter kekuatan password (Des 2026)
- Semua isian password (Masuk, Daftar + Ulangi, Reset + Ulangi) memakai komponen `SandiField` dengan tombol
  mata `.sandi-mata` di dalam `.sandi-wrap` (44×44 px, `aria-pressed`, `aria-label` "Tampilkan/Sembunyikan
  password") untuk berganti `type` password ↔ teks. Ikon garis SVG 20 px memakai `currentColor`.
- Tombol mata diposisikan tetap di tengah kanan input (`inset-block: 0; margin-block: auto`), tanpa
  `translate`/`transform` saat hover atau ditekan (memakai `!important` pada `translate` agar tidak ditimpa
  aturan global `button:active`), dan warna/latar ikon tidak berubah antar keadaan. Dua ikon (mata terbuka
  dan mata bercoret) ditumpuk di sel grid yang sama (`.sandi-ikon`) lalu bersilang dengan transisi opasitas
  dan rotasi kecil, sehingga ikon tidak bergeser. Kontrol bawaan browser (`::-ms-reveal`, `::-ms-clear`,
  `::-webkit-credentials-auto-fill-button`) disembunyikan agar tidak menumpuk dengan tombol mata aplikasi.
- Di bawah isian password baru (Daftar dan Reset) tampil `.sandi-ukur`: tiga batang 5 px yang menyala
  bertahap dengan animasi `sandiIsi`, label beranimasi `sandiPop` setiap tingkat berubah, dan warna status
  `--red` (lemah) / `--warn` (cukup) / `--ok` (kuat). Skor dihitung dari panjang (≥8, ≥12) dan keragaman kelas
  karakter (huruf kecil/besar, angka, simbol); teks memakai `aria-live="polite"` dan dihubungkan lewat
  `aria-describedby`. Animasi ikut berhenti pada `prefers-reduced-motion`.
- Placeholder "mis. Alwan" dihapus dari isian nama panggilan (form Daftar dan dialog Ubah Nama).

## Revisi: konsistensi navigasi, skor kosong, kontrol buku transaksi, dan auth (Des 2026)
- Navigasi `.nav-main` tetap `position: fixed` di bawah viewport (pill mengambang tengah ≥720 px, bilah penuh <720 px).
  `.nav-indikator` selalu disinkronkan ke tautan `aria-current="page"` (klik, popstate, resize, dan
  `prefers-reduced-motion` tidak lagi melewati penempatan indikator). Bilah nav memakai
  `view-transition-name: nav-utama` dengan `::view-transition-group` 0,001 dtk agar pill tidak ikut
  crossfade dan tertinggal di tab lama. Ruang bawah `main#konten-utama` 7,5 rem (mobile) / 8 rem (desktop),
  footer 8/8,5 rem, `scroll-padding-block-end` 7,5/8,5 rem.
- Skor Kesehatan Finansial saat "Data belum lengkap" menampilkan `-` redup berukuran sedang
  (`#sehat-skor[data-kosong="true"]`, 2–2,65 rem, `--muted`) di sebelah `/ 100`, bukan tanda hubung
  raksasa yang tampak seperti blok hitam/putih solid.
- Buku Transaksi: `.buku-kontrol` memisahkan baris filter (`#form-filter`: Bulan, Jenis, Cari keterangan,
  Terapkan) dari grup utilitas `.filter-utilitas` (Unduh CSV, Backup JSON, Impor JSON). Di ≤719 px tiga
  tombol utilitas menjadi grid 3 kolom sama lebar, sehingga tidak ada tombol yang turun sendirian.
- Tombol ganda dihapus: tautan "Ubah nama" di banner sapaan Ringkasan dihilangkan (cukup tombol "Ubah Nama"
  di bar akun); tombol header "Atur Anggaran" (`#btn-anggaran`) disembunyikan saat empty state Anggaran
  tampil (`keys.length === 0`) karena CTA utama sudah ada di tengah.
- Auth: tab Daftar memakai "Dengan mendaftar, Anda menyetujui…" dan subjudul "Cukup nama panggilan, email,
  dan password. Kode verifikasi dikirim ke email Anda."; tautan "Lupa password?" pindah ke baris label
  Password (`.sandi-label`, tinggi sentuh 44 px) di atas input sehingga area bawah tombol Masuk lebih ringkas.

## Revisi: tipografi Plus Jakarta Sans + IBM Plex Mono (Des 2026, dicabut)

> Bagian ini menggambarkan keadaan Desember 2026 yang kemudian dicabut. Tipografi
> kini Inter untuk semua teks dan angka; lihat "Revisi: audit konsistensi sistem
> desain" di bagian akhir.

- Inter dan berkas `public/fonts/inter-400-800-latin.woff2` dihapus. `src/app/layout.tsx` kini memuat
  Plus Jakarta Sans dan IBM Plex Mono lewat `next/font/google` (subset latin, bobot 400/500/600/700,
  `display: swap`) dan meneruskannya sebagai variabel CSS `--font-plus-jakarta` dan
  `--font-ibm-plex-mono`; `--f-text`/`--f-disp` menunjuk Plus Jakarta Sans, `--f-num` menunjuk
  IBM Plex Mono dengan fallback monospace. Font diunduh saat build lalu di-host sendiri di
  `/_next/static/media/`, jadi browser tidak memanggil Google Fonts saat halaman dibuka.
- Seluruh teks antarmuka, judul, label, tombol, badge, tab, dan nama kategori memakai Plus Jakarta Sans.
  Semua angka keuangan (saldo utama, total masuk/keluar, nominal tabel, angka grafik, skor kesehatan
  finansial, total aset/utang, ringkasan angka, serta input nominal `input[inputmode="decimal"]`)
  memakai IBM Plex Mono + `font-variant-numeric: tabular-nums`. Angka non-keuangan (tahun, nomor langkah,
  kode 404) tetap memakai Plus Jakarta Sans.
- Footer halaman depan dan aplikasi tidak lagi mencantumkan nama/kredit font. Header cache `/fonts/*`
  di `next.config.ts` dihapus, `public/sw.js` naik ke `kelola-uang-v5` dan hanya meng-cache `/_next/static/*`.
  Palet, tema, dan alur autentikasi/sinkronisasi tidak berubah.

## Revisi: OTP kotak per digit, sensor email, dan tombol Catat tengah (Des 2026)
- Kode OTP kini 6 digit dan diisi lewat 6 kotak terpisah (`OtpKotak` di `auth-panel.tsx`) untuk tahap
  verifikasi email dan reset password; ketik otomatis pindah kotak, backspace/panah bekerja, paste
  atau autofill OTP langsung mengisi semua kotak. Tombol kirim nonaktif sampai 6 kotak terisi.
- Alamat email di UI disamarkan (`samarkanEmail`: `al***@gmail.com`) pada pesan info, subjudul
  verifikasi, dan bar akun saat belum ada nama panggilan; email asli tetap dipakai untuk Supabase.
  Bar akun hanya menampilkan nama panggilan (tanpa awalan "Halo,"), atau email tersamar bila nama kosong.
- Navigasi bawah: tab Transaksi dihapus dan diganti tombol **Catat** menonjol di tengah
  (Ringkasan · Anggaran · **+ Catat** · Tujuan · Aset). Di mobile tombol bulat lime naik di atas bilah;
  di desktop pil lime menjorok di tengah. Buku Transaksi diakses lewat tautan "Riwayat transaksi →"
  di panel Aliran Saldo; indikator nav disembunyikan saat berada di halaman Transaksi.
- Tombol "Catat" ganda dihapus: CTA sapaan, tombol di grafik kosong, aksi Kesehatan Finansial saat
  berisi "Catat Pengeluaran", tombol header, dan tombol di empty state Anggaran. Aksi kontekstual
  lain (Atur Anggaran, Muat contoh data, dll.) tetap.

## Arah visual dan alasan keputusan (Des 2026)
- Dial: ENERGY 2 / RHYTHM 2 / MOTION 2. Energi seimbang karena produk keuangan butuh tenang namun
  tetap punya satu titik fokus kuat per layar (saldo, skor, demo). Ritme konsisten dengan beberapa
  jeda komposisi (hero dua kolom, strip janji, daftar fitur bernomor, panel bento kesehatan).
  Gerak terukur: hanya menjelaskan perubahan state (saldo bergulir, grafik tergambar, View
  Transitions navigasi) dan berhenti total saat `prefers-reduced-motion`.
- Warna: kertas `#FBFBF8` dan tinta `#0C0C0B` membentuk identitas buku besar; lime `#C9F24D` hanya
  untuk aksi utama, penanda aktif, dan cincin fokus karena di atas putih lime tidak terbaca sebagai
  isian tipis. Merah hanya untuk pengeluaran/lewat anggaran; hijau dan kuning hanya titik status.
- Tipografi: Plus Jakarta Sans dipilih karena bentuk humanisnya terbaca ramah untuk catatan harian;
  IBM Plex Mono untuk semua angka keuangan agar digit sejajar. Bobot hanya 400, 600, 700; tidak ada
  800 sintetis. Label kecil (kepala kolom tabel, caption formulir) memakai kalimat biasa 0,75rem
  tanpa kapital penuh, supaya terbaca sebagai penanda kolom, bukan judul.
- Bentuk: radius 2px (stempel/badge), 3px (tombol/input), 4px (kartu/panel), 0 untuk bilah grafik.
  Bayangan hanya untuk dialog (`0 12px 24px -16px` dan `0 16px 32px -20px`) serta bilah navigasi
  mengambang, karena keduanya benar-benar mengambang di atas konten. Header sticky solid tanpa blur.
- Gradasi: tidak ada gradasi aktif. Definisi lama `.brand .coin` dan `.btn-stamp` di lapis awal CSS
  tertimpa penuh oleh lapis "Bersih" menjadi warna solid (`--tanda-bg` dan `--accent`).
- Ikon: SVG garis buatan sendiri (rumah, centang, tanya, ekspor, target, grafik) dengan makna
  langsung pada tabnya; tidak memakai pustaka ikon pihak ketiga.
- Kontras: semua pasangan teks lolos WCAG AA. Pasangan `--warn` di atas `--bg-soft` (4,34:1) tidak
  dipakai sebagai teks; label meter kekuatan sandi berada di atas `--card` (4,92:1) dan status
  "perhatian" memakai `--ink` di atas `--warn-soft`.
- Nilai kosong ditulis dengan tanda hubung `-`, bukan em dash. Aplikasi menampilkan status "Memuat
  data akun..." dan panel galat dengan tombol "Coba lagi" bila data akun gagal dimuat, sehingga
  kegagalan jaringan tidak pernah menimpa data cloud dengan snapshot lokal kosong.


## Revisi: arah "produk finansial" (Des 2026)
- Alasan: tampilan editorial lime + mono terasa seperti template, bukan produk keuangan. Identitas hijau
  dipertahankan, tetapi neon lime dan seluruh monospace dibuang.
- Satu sumber token: `src/app/tokens.css`, dimuat lewat `import "./tokens.css"` di `layout.tsx` sebelum
  `globals.css` (impor CSS di dalam CSS tidak dijamin urutannya oleh Next). Blok `:root` duplikat di
  `aplikasi.css`, `page.css`, `legal.css`, `not-found.css` dihapus; semua halaman membaca variabel yang sama.
- Palet forest/emerald: aksen terang `#1F6F4A`, gelap `#46B07E`; latar `#FAF9F5` / `#0B0F0D`; kartu
  `#FFFFFF` / `#121815`. Status: merah `#B4452F` / `#F08A6E`, ok `#2F6B4A` / `#5CC08C`, warn
  `#8A5A12` / `#E8B65C`. Grafik: masuk `#1F6F4A`/`#46B07E`, keluar `#AC5233`/`#E08A6A` (versi terang
  digelapkan dari `#C4633F` karena hanya 3,83:1), seri ketiga `#2B6C7C`/`#5FA9BC`. Label sumbu memakai
  `--chart-label` (5,84:1 terang / 8,08:1 gelap), bukan garis grid.
- Tipografi: Inter (next/font, bobot 400/500/600/700) untuk semua teks dan angka; Plus Jakarta Sans dan
  IBM Plex Mono dicabut. `--f-num` tetap ada sebagai nama tetapi menunjuk Inter + `tabular-nums`. Odometer
  `.digit` kini `inline-size: 1ch` (bukan `0.58em`) dan `.hero-balance` tanpa `letter-spacing` negatif,
  karena lebar digit harus tepat 1ch agar strip tidak bergeser.
- Bentuk: radius 10px kartu, 8px tombol/input/badge, 999px pil (progress bar, pegangan sheet). Kartu =
  permukaan + radius + bayangan sangat tipis (`--shadow-kartu`), bukan garis 1px. `border: 1px` hanya
  untuk input, fokus, dan pemisah baris tabel. Progress bar semua menjadi pil; batang tren 4px.
- Navigasi satu markup dua tata letak (`nav.nav-main` di dalam `header.site`): >= 768px sebaris di header
  dengan tab aktif berbidang `--accent-soft`; < 768px menjadi bilah tetap di dasar, ikon di atas label 11px,
  tombol "+ Catat" bulat 52px terangkat di tengah, `env(safe-area-inset-bottom)`, dan ruang bawah pada
  `main`/`footer` hanya di ponsel. Metrik audit "tertutup" diukur setelah gulir ke dasar.
- Dialog: >= 768px modal terpusat (maks 32rem, 10px); < 768px bottom sheet selebar layar menempel dasar,
  radius atas 16px, pegangan 36x4px, aksi `sticky` di dasar area gulir sehingga Simpan selalu terlihat,
  target sentuh 48px. Tanggal tetap `<input type="date">` native.
- Ringkasan >= 860px dua kolom; di bawah 640px Potret Bulan Ini, Aliran Saldo, Tren Enam Bulan, Aset, dan
  Utang bertumpuk satu kolom tanpa overflow horizontal.
- Keadaan kosong Aset dan Utang punya tombol aksi langsung yang membuka dialog masing-masing.
- Auth: kartu di tengah vertikal pada >= 768px, padding horizontal 16px di ponsel, teks legal ganda di
  dalam kartu dihapus (tautan legal tetap di footer), placeholder email `nama@email.com`. Meter kekuatan
  sandi: segmen kosong memakai `--line-strong` agar terlihat di tema gelap, label berwarna `--red`/`--warn`
  /`--ok`.
- Sakelar tema (Uiverse MRez321, MIT) tetap bentuk dan animasinya; warnanya pindah ke token `--sakelar-*`
  dengan pasangan berkebalikan sehingga knob kontras 4,5:1 (terang) dan 12,9:1 (gelap), dari 1,41:1.
- Alat ukur: `scripts/audit-visual.mjs` (light+dark x 360/390/768/1024/1440) melaporkan jumlah elemen
  bergaris, overflow horizontal, font, radius, elemen tertutup nav, dan posisi kartu auth. Hasil akhir:
  0 garis, 0 overflow, 0 tertutup, Inter di semua teks.
- Alat ukur performa: `scripts/audit-performa.mjs` (390x844 @2x, CPU 4x, Slow 4G, median 3-5 muat)
  mencatat LCP/FCP/CLS/TBT, respons klik, byte per jenis aset, dan header cache/kompresi.

## Revisi: sapuan performa dan kebersihan (Des 2026)

- `/aplikasi` dirender statis dengan form auth. Skrip inline di `<head>` menandai
  `html[data-sesi="ada"]` bila `localStorage` menyimpan sesi akun, dan CSS menyembunyikan form sampai React
  menukarnya dengan kerangka muat. Efeknya: pengunjung tanpa akun langsung melihat form (LCP 3064 ms -> ~1396 ms
  pada 4x CPU), pengguna lama tidak melihat kedipan, dan paket Supabase (243 KB mentah) hanya dimuat saat sesi ada.
  Penanda dilepas saat keluar akun agar form kembali terlihat.
- Inter dipangkas ke 400/600/700 (bobot 500 hanya dipakai satu label sumbu grafik yang kini 600). Semua bobot
  memakai berkas variabel yang sama per subset, jadi byte font tidak bertambah, jumlah `@font-face` turun
  dari 28 ke 21 blok.
- Gradasi aksen dicabut dari koin merek, bilah kategori, bilah target, dan tombol utama: isi solid `--accent`,
  hover `--accent-bright` dalam 0,16 detik. Gradasi yang tersisa hanya gradasi transparan untuk memudar tepi
  (bayangan scroll dialog, kilau kerangka).
- `.nav-catat:hover .nav-catat-ikon` tidak lagi menggeser ikon 1px; hover hanya mengubah warna permukaan.
- Kerangka grafik memakai `--muted`, bukan `--line-strong`, supaya garis putus-putus tidak terbaca sebagai data.
- Dasbor dipisah ke `aplikasi-inti.tsx` lewat `next/dynamic` (`ssr: false`, kerangka sesi sebagai
  pemuat) dan chunk-nya mulai diunduh bersamaan dengan paket Supabase saat penanda sesi ada. Tamu hanya
  menghidrasi kartu auth. JS kirim `/aplikasi` 170 -> 151 KB gz, `/` 177 -> 158 KB gz (prefetch `/aplikasi`
  ikut mengecil); chunk dasbor 89 KB mentah tidak pernah dimuat tanpa sesi.
- TBT beranda tetap sekitar 1,3 dtk di CPU 4x. Long task pertama (746-777 ms, mulai 484-555 ms) adalah
  hidrasi pohon React App Router (react-dom 224 KB + react 163 KB mentah). Memblokir prefetch `/aplikasi`
  tidak menurunkan TBT (1159-1397 ms vs 897-1343 ms), jadi prefetch tetap dipakai.
- Manifest hanya menerima satu `theme_color`, jadi nilainya tetap `#FAF9F5`; status bar browser mengikuti
  `viewport.themeColor` yang punya pasangan light/dark.
- Region project Supabase tidak terekspos di respons REST (hanya `sb-project-ref`), jadi README menambahkan
  anjuran memilih region Singapore atau Jakarta saat membuat project.
- Service worker naik ke `v12` agar HTML statis baru (form auth + penanda sesi) tidak tersaji dari cache lama.
- Teks Ketentuan Layanan memakai titik, bukan pola "bukan X" di satu kalimat informasi keuangan.

## Revisi: palet limau, header satu baris, modal solid (Des 2026)

- Palet: aksen utama kembali ke hijau limau `#B8F23B` dengan teks `#0A0A0A` di kedua tema.
  Latar terang netral `#FAFAFA`, permukaan `#FFFFFF`, blok lembut `#F1F1F2`; mode gelap latar
  `#101012`, permukaan `#18181B`, blok lembut `#1B1B1F`. Tinta `#0A0A0A`/`#F4F4F5`, teks redup
  `#5B5B60`/`#A1A1AA`. Token baru `--accent-teks` (`#3F6212`/`#B8F23B`) dan `--accent-teks-hover`
  dipakai untuk teks berwarna aksen karena limau di atas putih belum cukup kontras sebagai teks;
  `--focus` memakai warna yang sama. Grafik memakai `--chart-1` (`#4D7C0F`/`#B8F23B`) agar garis,
  batang, dan label terbaca di kedua tema. Kontras WCAG 2.1: tinta/latar 19,0:1 terang dan 17,3:1
  gelap; redup 6,5:1 dan 7,4:1; teks aksen 6,8:1 dan 14,3:1; teks gelap di atas limau 14,9:1.
- `themeColor` viewport, `WARNA_TEMA` sakelar, dan manifest memakai `#FAFAFA`/`#101012`
  (`theme_color` manifest `#FAFAFA`). Indikator nav landing memakai `--accent` dengan teks
  `--accent-ink`.
- Tombol "Atur Anggaran" di panel Anggaran memakai `.btn-stamp` seperti aksi utama lain.
- Header desktop >= 768 px satu baris dalam grid tiga kolom: brand di kiri, empat tab di tengah
  (sejajar tengah viewport pada 768, 820, 1024, dan 1440 px), lalu tombol `+ Catat`, sakelar tema,
  dan menu akun `<details class="menu-akun">` (nama, `Ubah Nama`, `Keluar`) di kanan. Menu akun
  menggantikan bar akun di atas konten dan menutup saat klik item, klik luar, atau Escape. Ikon
  tab disembunyikan di desktop agar muat mulai 768 px.
- Mobile < 768 px tetap bilah bawah dengan empat tab dan FAB `+ Catat` bulat 52 px di tengah
  (`position: fixed`, `env(safe-area-inset-bottom)`), tanpa overflow horizontal pada 320 px.
- Dialog: permukaan `var(--surface)` solid dengan `opacity: 1`; animasi hanya menggeser tanpa
  meredupkan kotak. Backdrop `rgb(0 0 0 / 0.55)` + `backdrop-filter: blur(4px)`. Jarak antar-field
  diseragamkan lewat gap form, margin ganda dihapus, dan semua kontrol serta aksi tetap di dalam
  batas modal. Semua `<input>`, `<select>`, dan `<textarea>` memakai lebar 100%, `max-width: 100%`,
  `box-sizing: border-box`, dan `min-width: 0`; `.field` serta `.form-grid` memakai
  `min-inline-size: 0`, dan dialog serta form memakai `overflow-x: hidden`. Tepi kanan select
  Sumber dana / Akun sejajar dengan kolom Tanggal dan tombol Simpan Transaksi (selisih 0 px).
  Audit 320/360/390/768/820/1024/1440 px: overflow horizontal 0, overflow dialog 0,
  tidak ada kontrol keluar batas.
- Select `Sumber dana / Akun`, `Dari akun`, dan `Ke akun` memakai chevron SVG 16 px di dalam
  field (`right: 12px`, `pointer-events: none`, warna mengikuti `--muted` dan berubah ke `--ink`
  saat fokus). Panah bawaan dimatikan dengan `appearance: none` dan `-webkit-appearance: none`,
  padding kanan 36 px. Form memakai `width: 100%`, `min-width: 0`, `box-sizing: border-box`.
  Baris aksi memakai `display: flex`, `justify-content: flex-end`, `gap: 12px` sehingga Batal
  dan Simpan Transaksi berdampingan di kanan, sejajar dengan tepi kanan field (selisih 0 px pada
  320 sampai 1440 px, tema terang dan gelap). Di bawah 640 px dialog memakai padding 16 px,
  `max-height: 90dvh`, dan `overflow-y: auto`.
- Baris `Jenis transaksi` memakai grid tiga kolom sama lebar (`repeat(3, 1fr)`,
  gap 8 px, lebar 100%) sehingga tepi kiri dan kanannya sejajar dengan input di bawahnya.
  Di bawah 480 px label dipadatkan agar teks `Pengeluaran`, `Pemasukan`, dan `Transfer` tetap
  muat tanpa overflow pada 320 px.
- Semua `input`, `select`, dan `textarea` mempertahankan latar `--bg-soft` saat `:focus` dan
  `:focus-visible` di kedua tema. Penanda fokus memakai `outline: none` dengan cincin
  `box-shadow: 0 0 0 2px var(--focus)` (hijau zaitun gelap di terang, limau di gelap). Isian
  yang tidak valid tetap memakai latar `--red-soft` dengan cincin fokus dan garis merah.
- Backdrop `dialog::backdrop` memakai `position: fixed; inset: 0; width: 100vw;
  height: 100dvh; z-index: 999` sehingga lapisan gelap dan blur menutup seluruh viewport dari
  atas sampai bawah pada semua posisi gulir. Selama ada dialog modal terbuka, skrip memasang
  `document.body.style.overflow = 'hidden'` dan `document.documentElement.style.overflow = 'hidden'`
  (html ikut dikunci karena halaman memakai `overflow-x: clip`, sehingga body saja belum
  menghentikan gulir viewport) lewat pemantau atribut `open`, lalu mengembalikan nilai inline
  semula saat dialog terakhir ditutup (termasuk lewat Escape atau klik backdrop).
- Service worker naik ke `v14`; audit visual melaporkan 0 garis, 0 overflow, 0 elemen tertutup
  nav pada 10 kombinasi tema dan lebar.

## Revisi: modal sejajar, fokus limau, navbar bawah desktop (Des 2026)

- Modal Catat Transaksi: semua `.field` di dalam dialog memakai `align-items: stretch`, dan fieldset, grid, pilihan jenis, baris aksi, input, select, serta textarea memakai `width/inline-size: 100%`, `max-width: 100%`, `box-sizing: border-box`. Audit 320/390/768/1024/1440 px: tepi kanan Jumlah, Keterangan, Tanggal, Sumber dana / Akun, pilihan jenis, baris tombol, dan Simpan Transaksi sama (selisih 0 px).
- Fokus input, select, dan textarea mempertahankan latar `--bg-soft` dan memakai cincin `box-shadow: 0 0 0 2px var(--accent)` (#B8F23B) dengan `outline: none` serta border transparan. Isian tidak valid tetap memakai latar `--red-soft` dengan garis merah dan cincin limau.
- Navigasi desktop >= 768 px kembali menjadi bilah mengambang di dasar layar: `position: fixed; bottom: 20px`, lebar 560 px, berisi Ringkasan, Anggaran, + Catat di tengah, Tujuan, dan Aset. Header atas hanya memuat logo di kiri serta sakelar tema dan menu akun di kanan.
- Konten utama desktop memakai `padding-bottom: 112px` dan footer 112 px agar bilah tidak menimpa konten atau tautan footer. Ponsel < 768 px tetap memakai bilah penuh dengan FAB bulat di tengah. Tombol Catat kini berada di dalam satu pohon `<nav>` yang sama.
- Service worker naik ke `v15`. Audit visual 10 kombinasi tema dan lebar: 0 garis, 0 overflow horizontal, 0 elemen tertutup nav. Fokus Jumlah dan Keterangan terukur `rgb(184, 242, 59) 0 0 0 2px` dengan latar `rgb(241, 241, 242)` di terang dan `rgb(27, 27, 31)` di gelap.

## Revisi: cincin fokus input mengikuti radius (Des 2026)

- Semua `input`, `select`, dan `textarea` memakai `outline: none !important` pada `:focus` dan `:focus-visible`. Aturan fokus global tidak lagi menyertakan kontrol formulir.
- Indikator fokus digambar dengan `box-shadow: 0 0 0 2px #b8f23b` sehingga mengikuti `border-radius` 8 px kontrol tanpa sudut siku-siku atau garis ganda. Latar `--bg-soft` tetap dipertahankan, dan isian tidak valid tetap memakai latar `--red-soft` dengan garis merah serta cincin limau.
- Service worker naik ke `v16`.

## Revisi: fokus modal sama dengan halaman Masuk (Des 2026)

- Aturan fokus isian disatukan untuk `.auth-form` (Email dan Password) serta semua `input`, `select`, dan `textarea` di dialog: latar `--bg-soft`, `outline: none !important`, `border: 0`, dan `box-shadow: 0 0 0 2px #b8f23b` mengikuti `border-radius` 8px.
- `#form-transaksi` diberi padding 4px dengan margin -4px dan lebar `calc(100% + 8px)` agar cincin fokus 2px tidak terpotong `overflow-x: hidden; overflow-y: auto`, tanpa menggeser tepi kiri-kanan isian, tombol, maupun judul.
- Audit 320/390/768/1024/1440 px: tepi kanan Jumlah, Keterangan, Kategori/Tanggal, Sumber dana / Akun, pilihan jenis, baris tombol, dan Simpan tetap sama; selisih 0 px. Piksel cincin fokus modal kini utuh di keempat sisi dengan lebar cincin setara input Email di halaman Masuk.
- Service worker naik ke `v17`.

## Revisi: catat transaksi lewat suara (Des 2026)

Fitur baru di alur Catat: pilihan lewat mikrofon, dengan ringkasan sebelum
disimpan. Tidak ada dependensi baru dan alur simpan manual tidak berubah.

- **Dua jalan masuk.** Di dialog Catat Transaksi ada tombol "Catat lewat suara".
  Menekannya membuka dialog suara tersendiri (form ditutup dulu supaya dua
  dialog modal tidak bertumpuk). Sesudah dialog suara ditutup tanpa menyimpan,
  form Catat kembali terbuka dengan isian yang tadi, jadi hasil suara bisa
  diperbaiki secara manual.
- **Dialog suara.** Pilihan arah uang (Pengeluaran / Pemasukan / Transfer)
  memakai segmented control: radio bawaan disembunyikan di dalam `label` (tetap
  ada di pohon aksesibilitas) dan seluruh kotak jadi sasaran sentuh setinggi
  44 px. Teks 12,8 px, padding 8 px, jadi ketiga label muat di 360 px tanpa
  terpotong. Tombol mikrofon besar dengan lingkaran limau saat mendengarkan.
  Hasil akhir muncul sebagai ringkasan lima baris: jenis, jumlah, keterangan,
  kategori, akun. Tombol Simpan baru muncul dan aktif setelah nominal dan
  keterangan terbaca. Kalau belum lengkap, tombol Ulangi disediakan dan nilai
  kosong ditulis "Belum terbaca", bukan "Rp 0".
- **Ubah detail sebelum simpan.** Di bawah ringkasan ada dua pemilih: Jenis
  (Pengeluaran / Pemasukan / Transfer) dan Sumber dana (Tunai / Bank /
  E-Wallet). Mengubah Jenis langsung menyesuaikan ringkasan: ke Transfer
  menyusun "Transfer X ke Y" dan menyembunyikan pemilih sumber dana (transfer
  memakai Dari dan Ke), kembali ke Pengeluaran atau Pemasukan memulihkan
  keterangan dan kategori hasil ucapan asli, bukan menyisakan teks "Transfer".
  Pemilih sumber dana langsung dipakai saat menyimpan.
- **Arah uang.** Kalau kalimat menyebut arah (gaji, bonus, jual, terima), kata
  itu yang menang. Kalau tidak, arah pilihan pengguna yang dipakai, sehingga
  cukup mengucapkan "lima juta dari bank" saat Pemasukan aktif. Kata "transfer"
  dan "tarik tunai" selalu menghasilkan transfer.
- **Parser (`logic/suara.ts`).** Murni tanpa DOM agar bisa diuji terpisah.
  Menerima digit (`25.000`, `350000`), satuan (`15rb`, `50k`, `2,5 juta`), dan
  kata bilangan (`dua puluh lima ribu`, `seratus ribu`, `tiga juta dua ratus
  ribu`). Pengenal suara menutup kalimat dengan titik, jadi pemisah di ujung
  token (`15.000.`, `25.000,`) dibuang sebelum angka dibaca; ini juga berlaku
  untuk kata satuan (`15 ribu.`, `2,5 juta.`) dan titik di ujung keterangan.
  Nominal diambil dari segmen angka terbesar yang minimal 1.000.
  Kategori jatuh ke "Lainnya" kalau tidak ada kata yang cocok, sehingga
  ringkasan tidak pernah kosong.
- **Keterangan bersih.** Sebelum keterangan disimpan, kata cara bayar dibuang
  sebagai satu frasa, bukan satu per satu: `pesen nasi goreng 25.000 bayar
  pakai gopay` menjadi "Pesen nasi goreng", bukan "Pesen nasi goreng bayar".
  Penyebutan akun dibuang bersama kata sambung di depannya (`pakai`, `pake`,
  `lewat`, `dari`, `ke`, `bayar`), begitu juga kata `bayar`, `dibayar`, dan
  `harga` yang berdiri sendiri. Sisa angka yang bukan nominal terpilih tidak
  pernah masuk keterangan, jadi `beli kopi 15.000 harga 20.000` menjadi
  "Beli kopi" dengan jumlah Rp 20.000.
- **Tombol suara ringkas di form Catat.** Baris di atas isian memuat tombol
  "Suara" setinggi 40 px (ikon mikrofon 18 px + satu kata) dan satu kalimat
  petunjuk. Di 360 px tombol 86 px dan baris 325 px, 0 px luber; sheet Catat
  tetap satu area gulir.
- **Transkrip langsung.** Selama mikrofon menyala, teks yang sedang dikenali
  tampil di kotak `#suara-transkrip` dengan label "Mendengarkan" dan titik
  berdenyut. Sesudah mikrofon berhenti, labelnya menjadi "Terdengar" dan teks
  akhir menetap supaya bisa dibaca ulang sebelum menyimpan.
- **Balasan singkat.** Di atas ringkasan ada satu kalimat yang menyebut jenis,
  kategori, nominal, cara bayar, dan keterangan, lalu bertanya "Sudah sesuai?".
  Contoh hasil uji: "Oke, pengeluaran Makanan & Minuman Rp 25.000 via QRIS untuk
  Beli kopi. Sudah sesuai?". Kalimatnya disusun dari hasil parser, jadi nominal
  yang tidak terdengar disebut sebagai belum terbaca, bukan dikarang. Nama
  dompet yang sudah ada di keterangan tidak diulang di balasan.
- **Ubah Jenis dan Akun.** Dua pemilih di bawah ringkasan langsung mengubah
  hasil: ke Transfer menyusun "Transfer X ke Y", kembali ke Pengeluaran atau
  Pemasukan memulihkan keterangan dan kategori ucapan asli. Kalau kalimatnya
  sejak awal memang transfer, keterangan berubah menjadi "Transfer ke <tujuan>"
  supaya tidak menyebut akun asal padahal jenisnya sudah pengeluaran. Selama
  sumber dana QRIS belum dipilih, isian sumber dana mulai tanpa nilai dengan
  label "Pilih sumber dana" dan Simpan terkunci.
- **Tanggal dari ucapan.** Kalimat yang menyebut waktu mengisi tanggal: "kemarin"
  dan "3 hari lalu" dihitung dari hari ini, "12 desember" dan "tanggal 12
  desember 2026" dibaca sebagai tanggal penuh. Kata waktu itu dibuang dari
  keterangan, dan angkanya tidak ikut dihitung sebagai nominal. Isian tanggal
  tetap bisa dibetulkan sebelum disimpan, dan simpan memakai tanggal itu.
- **Endpoint `/api/ekstrak`.** Menerima `{ teks, arah, tanggal }` dan membalas
  `{ arah, jumlah, kategori, akun, perluKonfirmasi, metode, keterangan, tanggal,
  balasan, dari?, ke? }`. Parser yang sama dipakai di perangkat dan di server,
  jadi tidak ada layanan AI luar, tanpa kunci API, dan tanpa dependensi baru.
  Tanggal divalidasi ke bentuk `YYYY-MM-DD`. Kalau jawaban server datang setelah
  pengguna membetulkan jenis atau akun, balasan server tidak dipakai supaya tidak
  bertentangan dengan ringkasan. `akun` bernilai `null` dan `perluKonfirmasi`
  bernilai `true` kalau cara bayarnya QRIS tapi sumber dananya belum disebut.
- **Cara bayar menunjuk sumber dana.** Dompet digital dipetakan ke akun E-Wallet:
  GoPay, OVO, DANA, ShopeePay, LinkAja. Nama dompetnya dipertahankan di
  keterangan karena akun hanya menyimpan kelompoknya, jadi "beli kopi 15 ribu
  dana" menjadi "Beli kopi DANA" dengan akun E-Wallet. Bank dan alat bayar bank
  dipetakan ke akun Bank: BCA, Mandiri, BRI, BNI, BSI, BJB, Jago, SeaBank,
  debit, kartu kredit, transfer, rekening. Dompet diperiksa lebih dulu, sehingga
  "qris dana" mengikuti DANA dan "qris bca" mengikuti Bank.
- **QRIS tanpa sumber dana tidak ditebak.** Kata `qris`, `kris`, `qr`, `q-ris`,
  `kyu ris`, dan `q r` hanya cara bayar. Tanpa dompet atau bank yang disebut,
  akun dibiarkan kosong, pratinjau menampilkan "Pilih sumber dana", pilihan
  sumber dana mulai tanpa nilai, Simpan terkunci, dan balasannya berbunyi
  "Sumber dana QRIS-nya belum terdengar... Pilih sumber dananya di bawah sebelum
  disimpan." Begitu pengguna memilih Tunai, Bank, atau E-Wallet, catatan
  berganti "Periksa sekali lagi, lalu simpan." dan Simpan aktif. Kata QRIS
  sendiri tidak pernah masuk keterangan.
- **Jenis tetap dihitung terpisah.** Kalimat belanja yang menyebut cara bayar
  (`beli kopi 25 ribu bayar pakai transfer`, `bayar listrik 200 ribu transfer`,
  `bayar 50 ribu pakai qris`) tetap Pengeluaran, bukan Transfer. Transfer hanya
  berlaku kalau kalimatnya memang memindahkan dana (`dari`, `ke`, `rekening`,
  `atm`). Untuk balasan, label yang disebut pengguna dipakai apa adanya: QRIS,
  GoPay, OVO, DANA, ShopeePay, LinkAja, debit, kartu kredit, transfer, BCA,
  Mandiri, BRI, BNI, BSI, BJB, Jago, SeaBank.
- **Akun dari ucapan.** Nama akun dicocokkan tanpa spasi dan tanda hubung,
  jadi "e wallet", "e-wallet", "ewalet", "go pay", "dompet digital", dan
  "m banking" semuanya terbaca. Frasa terpanjang dicoba lebih dulu supaya
  "dompet digital" tidak menjadi "dompet" yang menyisakan kata "digital".
  Di ponsel pengenal suara sering memecah satu kalimat menjadi dua hasil akhir
  ("beli kopi lima belas ribu", lalu "pakai e wallet"). Karena itu mikrofon
  tidak langsung ditutup saat jumlah dan keterangan terbaca: penutupan ditunda
  1,6 detik, dan ditahan selama kalimat berhenti di kata sambung seperti
  "pakai", "lewat", "bayar", atau "e".
- **Kotak bantuan.** Hanya terlihat saat pengenalan suara gagal dan langsung
  disembunyikan begitu kalimat berhasil terbaca, sehingga ringkasan tidak
  bercampur petunjuk. Isinya dua jalan keluar, dan tombol "Ketik transaksi"
  berpindah ke form Catat tanpa mengetik ulang apa pun.
- **Mikrofon dipegang sampai kalimat lengkap.** Pendengar browser berhenti
  sendiri setelah beberapa detik hening, jadi pengguna yang masih menyiapkan
  kalimat kehilangan giliran. Dialog menyalakannya lagi otomatis selama
  nominal atau keterangan belum lengkap (paling banyak tiga kali berhenti tanpa
  satu kata). Hening tidak dilaporkan sebagai galat. Potongan ucapan yang
  terbelah dua sesi digabung tanpa mengulang kata yang sama, jadi "beli kopi
  susu" lalu "dua puluh lima ribu rupiah" menjadi satu transaksi Rp 25.000
  "Beli kopi susu". Setelah lengkap mikrofon langsung ditutup supaya tidak ikut
  merekam percakapan sekitar, dan tombol berubah dari "Selesai bicara" menjadi
  "Tekan untuk bicara".
- **Dialog tidak terpotong di layar pendek.** Sheet disusun tiga bagian:
  `.suara-kepala` (judul, `flex: none`), `.suara-isi` (isi yang digulir,
  `flex: 1 1 auto; min-block-size: 0; overflow-y: auto`), dan `.suara-aksi`
  (baris tombol, `flex: none`, garis atas, latar `--surface`, padding bawah
  ditambah `env(safe-area-inset-bottom)`). Dialog sendiri `overflow: hidden`
  dengan `max-block-size: 92dvh`, jadi hanya isi yang menggulir dan tombol
  tidak pernah menutup baris Kategori atau catatan "Periksa sekali lagi".
  Diukur setelah digulir penuh ke bawah pada 360x640, 390x844, 414x896, dan
  768x1024 di kedua tema: Kategori dan catatan sepenuhnya di atas baris aksi,
  0 px tumpang tindih, 0 px geser horizontal.
- **Keadaan tombol.** Diam: garis `--kontrol-line`, latar `--surface`. Aktif:
  isi limau dan lingkaran berdenyut 1,4 detik. Blok reduced-motion di akhir
  berkas mematikan denyut. Tinggi tombol 111 px, aksi 48 px.
- **Pesan.** Status memakai `role="status"` dan `aria-live="polite"`. Galat izin
  mikrofon, mikrofon tidak ada, tidak ada suara, dan tanpa koneksi punya kalimat
  masing-masing.
- **Saat layanan suara tidak terjangkau.** Web Speech mengirim bunyi ke layanan
  milik pembuat browser, dan layanan itu bisa gagal dihubungi walau internet
  pengguna normal (misalnya diblokir jaringan kantor atau build browser tanpa
  dukungan). Kalau kode galatnya `network` atau `language-not-supported`, dialog
  menampilkan kotak bantuan berisi dua jalan keluar: buka di Chrome ponsel
  Android, atau pakai isian biasa di form Catat. Status memakai kalimat
  "Layanan pengenalan suara browser tidak bisa dihubungi dari perangkat ini",
  bukan menyalahkan koneksi pengguna.
- **Privasi dan kebersihan.** Mikrofon dihentikan dan objek pengenal dilepas
  saat dialog ditutup, Batal, Escape, atau halaman dilepas. Kebijakan Privasi
  punya bagian "Pencatatan dengan suara" yang menyebut bunyi dikirim ke layanan
  pengenalan suara pembuat browser saat tombol ditekan, dan tidak disimpan oleh
  aplikasi.
- **Fallback tanpa suara.** Kalau browser tidak punya Web Speech API, baris
  tombol suara disembunyikan dan diganti satu catatan: "Browser ini belum
  mendukung pencatatan suara. Isi form di bawah seperti biasa." Kalau izin
  mikrofon ditolak, status berbunyi "Izin mikrofon ditolak...", kotak bantuan
  berganti menjadi satu paragraf tanpa daftar langkah, dan tombolnya berbunyi
  "Isi form manual" yang membuka form Catat dengan isian apa adanya. Dua jalur
  itu diuji dengan pengenal suara tiruan yang melempar `not-allowed` dan dengan
  `SpeechRecognition` dihapus.
- **Verifikasi.** Kalimat uji parser menghasilkan jenis, nominal, kategori,
  keterangan, akun, dan tanggal yang dimaksud, termasuk lima ejaan QRIS,
  kalimat belanja yang menyebut transfer, dan empat bentuk waktu. Uji browser
  dengan pengenal suara tiruan: transkrip sementara tampil dengan label
  "Mendengarkan", kalimat akhir "beli kopi 25 ribu pakai qris" mengisi ringkasan
  `Pengeluaran / Rp 25.000 / Beli kopi / Makanan & Minuman / Pilih sumber dana`
  dengan balasan "Sumber dana QRIS-nya belum terdengar...", Simpan terkunci
  sampai sumber dana dipilih; setelah E-Wallet dipilih, balasan menjadi "Oke,
  pengeluaran Makanan & Minuman Rp 25.000 via E-Wallet untuk Beli kopi. Sudah
  sesuai?" dan transaksi tersimpan dengan akun E-Wallet. Sesudah mikrofon
  berhenti label transkrip berubah "Terdengar". Ucapan "kemarin beli kopi 25
  ribu pakai qris" mengisi tanggal 2026-12-25 dan yang tersimpan juga
  2026-12-25. Simpan menambah satu transaksi dan menutup dialog tanpa membuka
  form lagi; Batal memulihkan form beserta isiannya; kalimat tanpa nominal
  mengunci Simpan. Mengubah Jenis ke Transfer lalu kembali ke Pengeluaran
  memulihkan "Beli kopi" / "Makanan & Minuman".
  Diukur pada 360x640, 390x844, 414x896, ditambah uji lama pada 768, 1024, dan
  1440 px di kedua tema: 0 px geser horizontal, tombol suara 40 px dan tidak
  luber, isian tanggal di dalam dialog, 0 tumpang tindih dengan baris aksi.
  Uji endpoint langsung: `POST /api/ekstrak` dengan "beli kopi 25 ribu pakai
  qris" membalas 200 dengan `{ arah: "keluar", jumlah: 25000, kategori:
  "Makanan & Minuman", akun: null, perluKonfirmasi: true, metode: "QRIS",
  keterangan: "Beli kopi", tanggal: "2026-12-25" }`. `tsc --noEmit` dan eslint
  exit 0, `next build` sukses.
- **Verifikasi pemetaan sumber dana.** Uji browser dengan pengenal suara tiruan,
  360x640: "beli kopi 15 ribu dana" menghasilkan Rp 15.000, akun E-Wallet,
  keterangan "Beli kopi DANA", dan tersimpan dengan akun E-Wallet. "beli kopi 15
  ribu qris bca" menghasilkan akun Bank dan tersimpan sebagai Bank. "beli kopi
  15 ribu qris" menghasilkan akun kosong, teks "Pilih sumber dana", isian sumber
  dana tanpa nilai, Simpan terkunci, balasan "Sumber dana QRIS-nya belum
  terdengar..."; setelah memilih Bank, catatan berganti "Periksa sekali lagi,
  lalu simpan." dan transaksi tersimpan dengan akun Bank. GoPay, OVO, ShopeePay,
  dan LinkAja masing-masing E-Wallet dengan nama dompet di keterangan; BCA,
  Mandiri, Jago, SeaBank, transfer, dan debit masing-masing Bank. "qris dana"
  mengikuti DANA, "qris gopay" mengikuti GoPay. Regresi: uji Jenis cepat,
  uji dialog, uji akun, dan uji geser tetap 0 galat, 0 px geser horizontal,
  0 tumpang tindih pada 360, 390, 414, 768, 1024, dan 1440 px di kedua tema.
- **Verifikasi awal (gelombang pertama, sebelum transkrip dan tanggal).**
  18 kalimat uji parser menghasilkan jenis, nominal, kategori,
  keterangan, dan akun yang dimaksud, termasuk lima ejaan QRIS dan kalimat
  belanja yang menyebut transfer. Uji browser dengan pengenal suara tiruan:
  ringkasan muncul benar, Simpan menambah satu transaksi dan menutup dialog tanpa
  membuka form lagi, Batal memulihkan form beserta isiannya (12.000 dan Parkir),
  arah Pemasukan bekerja untuk kalimat tanpa kata arah, kalimat tanpa nominal
  mengunci Simpan, galat izin tampil merah, dan mengubah Jenis ke Transfer lalu
  kembali ke Pengeluaran memulihkan "Beli kopi" / "Makanan & Minuman", bukan
  menyisakan teks "Transfer". Uji sambung ulang: sesi pertama mati tanpa suara
  lalu menyala lagi, ucapan terbelah dua sesi menghasilkan Rp 25.000
  "Beli kopi susu" dan mikrofon berhenti setelah lengkap. Diukur pada 360, 390,
  768, 1024, dan 1440 px di kedua tema: 0 px geser horizontal, semua kontrol di
  dalam dialog, 0 tumpang tindih. Kontras teks: 15,99:1 (tombol aktif), 6,75:1
  dan 6,91:1 (status). `tsc --noEmit` dan eslint exit 0, `next build` sukses.
- **Kalimat pemasukan yang menyebut transfer.** "Gaji masuk 2 juta transfer BCA"
  sebelumnya terbaca sebagai transfer keluar "Transfer Bank ke Tunai". Sekarang
  kata `transfer` hanya menandakan pemindahan dana kalau kalimatnya juga
  menyebut `dari`, `ke`, `rekening`, atau `atm`. Kalau sumbernya jelas pemasukan
  (gaji, bonus, jual, terima), hasilnya tetap Pemasukan dengan kategori Gaji dan
  akun Bank. Diuji di node: jenis masuk, kategori Gaji, akun Bank, keterangan
  "Gaji". Regresi "transfer 50 ribu ke gopay", "tarik tunai 500 ribu",
  "top up gopay dari bca", "bayar listrik 200 ribu transfer", "beli kopi pakai
  transfer", dan "lima juta dari bank" tidak berubah.
- **Tautan Panduan Suara di footer.** Baris legal footer kini berbunyi
  "Kebijakan Privasi · Ketentuan Layanan · Panduan Suara". Butir ketiga adalah
  `<button>` karena membuka dialog, bukan berpindah halaman, tapi tampilannya
  disamakan dengan dua tautan di sebelahnya: `font-weight` 600, warna `--ink`,
  garis bawah `--line-strong`, latar transparan, `border: 0`, tanpa ikon.
  Barisnya memakai flex dengan `align-items: baseline` dan pemisah `·` sebagai
  elemen sendiri, karena `<button>` tidak bisa benar-benar `display: inline` dan
  sebelumnya duduk 2 px lebih rendah dari tautan.
- **Sasaran sentuh tetap 44 px.** Batang klik ditaruh di `::after` bertinggi
  1,55em yang dipusatkan tiap tautan, jadi kotak teks tidak ikut meninggi dan
  ketiga butir tetap satu garis. Terukur 43,3 sampai 43,8 px untuk tautan dan
  tombol, sama persis satu sama lain.
- **Satu baris di 360 px.** Tiga tautan butuh 344,98 px sedangkan paragrafnya
  hanya 328 px, jadi baris selalu pecah dua. Di bawah 480 px huruf footer
  diturunkan ke 0,76rem dan jarak pemisahnya ke 0,25rem: hasil ukur 323,3 px
  dari 328 px, selisih dasar teks 0 px, 0 px geser horizontal.
- **Dialog Panduan Suara.** Sheet pendek yang langsung mengarahkan pengguna
  menyebut nama sumber dana. Subjudul: "Ucapkan satu kalimat di tombol Suara,
  langsung sebut nama dompet digital atau bank yang dipakai supaya akun terisi
  otomatis." Tiga contoh ucapan: dompet digital "Kopi 15 ribu pakai DANA" (DANA,
  OVO, GoPay, ShopeePay, LinkAja), bank "Gaji masuk 2 juta transfer BCA"
  (BCA/BCA Mobile, BRI/BRImo, BNI, Mandiri/Livin', BSI, Jago, SeaBank), dan tunai
  "Bayar parkir 5 ribu tunai" dengan catatan bahwa tanpa nama dompet digital
  atau bank, akun otomatis terisi Tunai. Paragraf panjang soal QRIS dihapus
  supaya panduan ringkas; alur QRIS tanpa sumber dana tetap berjalan di parser
  dan tetap minta pengguna memilih sumber dana. Pembungkusnya mengikuti pola
  dialog nama: `showModal`/`close` di `useEffect`, `onClose`, klik latar lewat
  pemeriksaan target, Escape bawaan browser, judul `aria-labelledby`, dan satu
  tombol "Tutup" setinggi 48 px.
- **Verifikasi footer dan panduan.** Diukur pada 360, 390, dan 1440 px di kedua
  tema untuk empat tab (Ringkasan, Anggaran, Tujuan, Aset), 24 kombinasi:
  semuanya satu baris, dasar teks rata, 0 px geser horizontal, `font-size`
  12,16 px di ponsel dan 13,12 px di desktop, berat dan garis bawah sama antara
  tautan dan tombol, latar transparan dan `border: 0 px`. Dialog versi ringkas:
  di 360 px 360x718 yang menempel ke tepi bawah viewport, di 390 px 390x718, di
  1440 px 512x469 di tengah layar, 0 px konten luber, tombol Tutup 48 px, kata
  QRIS tidak lagi muncul di teks, dan menutup lewat tombol berhasil di semua
  ukuran dan tema. Escape menutup, klik luar menutup, klik dalam dialog tidak
  menutup. `tsc --noEmit` dan eslint exit 0, `next build` sukses.
- **Nama aplikasi bank.** Merek aplikasi bank ikut dikenali sebagai akun Bank:
  `brimo` dan `bri mobile`, `bca mobile`, `mybca`, `livin`, `livin mandiri`,
  `mandiri mobile`, `bni mobile`, `bsi mobile`, dan `jago mobile`. Uji parser:
  "kopi 15 ribu pakai brimo" menjadi Kopi / Bank / BRI, "bayar listrik 200 ribu
  bca mobile" menjadi Listrik / Bank / BCA, "beli pulsa 50 ribu mybca" menjadi
  Beli pulsa / Bank / BCA, dan "makan siang 30 ribu livin" menjadi Makan siang /
  Bank / Mandiri. Regresi "transfer 50 ribu ke gopay", "tarik tunai 500 ribu",
  "top up gopay dari bca", "beli kopi pakai transfer", "bayar listrik 200 ribu
  transfer", dan "lima juta dari bank" tidak berubah.
- Service worker naik ke `v29` setelah tombol suara, transkrip, balasan, dan
  isian tanggal masuk.
- Service worker naik ke `v30` setelah pemetaan sumber dana QRIS, dompet, dan
  bank.
- Service worker naik ke `v31` setelah tautan Panduan Suara dan koreksi
  kalimat pemasukan yang menyebut transfer.
- Service worker naik ke `v32` setelah panduan suara diringkas dan nama
  aplikasi bank dikenali.
- **Belum terverifikasi.** Mikrofon sungguhan, aksen dan suara bising, Safari
  dan iOS, serta pembaca layar belum diuji. Semua uji browser memakai pengenal
  suara tiruan, jadi akurasi pengenalan dan perilaku izin di perangkat asli
  masih terbuka. Pemilik akan mengetesnya langsung dari ponsel. Untuk Panduan
  Suara, pembaca layar pada `<dialog>` bawaan dan perilaku tombol Tutup dengan
  VoiceOver/TalkBack juga belum diuji.

## Revisi: audit konsistensi sistem desain (Des 2026)

Audit tujuh tahap pada `redesign-produk-finansial`, dengan pembanding snapshot
58 grup (5 lebar x 2 tema x 5 tab, ditambah 4 lebar Auth) yang mengukur 29 selector
dan 30 properti. Setiap tahap dibandingkan terhadap baseline sebelum dinyatakan selesai.

- **Duplikasi CSS.** `input/select/textarea` sebelumnya punya dua blok identik; kini satu.
  Tabel buku besar tiga blok menjadi satu, dan `tr.hari th` dipindah sesudah container
  query agar nilai tipografinya menang tanpa salinan kedua. `dialog::backdrop`,
  `.cat-bar`, `.cat-sisa`, `.tren-*`, dan `.grafik-*` masing-masing satu definisi.
  Selisih snapshot terhadap baseline: 0 dari 58 grup.
- **Bahasa fokus.** Isian, OTP, dan kartu pilih Kesehatan memakai satu penanda: cincin
  `box-shadow 0 0 0 2px #b8f23b`, `outline: none`, latar `--bg-soft` yang dipertahankan.
  Kartu pilih memakai cincin inset karena tombolnya menutupi seluruh kartu. Tombol mata
  password kini punya umpan balik hover, tekan, dan fokus.
- **Sheet mobile satu area gulir.** `dialog` memakai `overflow: hidden` dengan
  `block-size: min(92dvh, 100%)`; hanya `dialog > form` yang menggulir. Terukur di
  360x640, 360x780, 390x844, dan 767x700: jumlah wadah yang bisa digulir = 1, tinggi sheet
  588,8 sampai 776,5 px, jarak ke tepi bawah 0 px, radius atas 16 px, pegangan sticky.
- **Token motion.** Tiga variabel durasi di `tokens.css`: `--t-cepat: 0.16s`,
  `--t-standar: 0.22s`, `--t-lambat: 0.25s`. Semua transisi dan animasi aplikasi memakai
  rentang itu. Durasi di luar rentang yang sebelumnya ada (0,3s, 0,32s, 0,34s, 0,45s,
  0,55s, 0,6s) tidak lagi muncul di hasil `getComputedStyle` saat login.
- **Dialog masuk dan keluar.** Memakai properti diskret (`opacity`, `scale`, `translate`)
  dengan `allow-discrete` dan `@starting-style`, jadi dialog berangsur turun saat ditutup
  alih-alih hilang seketika. Terukur: saat ditutup `display: flex`, `opacity` 0,1 sisa
  animasi, lalu `display: none`; `::backdrop` memudar bersamaan.
- **Reduced motion.** Satu blok `prefers-reduced-motion: reduce` di akhir berkas
  menggantikan lima blok tersebar. Terukur dengan emulasi: durasi transisi 0,01ms.
- **Kontras kontrol.** Token baru `--kontrol-line` (`#8A8A8A` / `#6E6E78`) khusus untuk
  garis yang membawa makna kontrol: pegangan sheet dan segmen kosong meter sandi. Rasio
  terhadap permukaan 3,45 / 3,51 (surface), 3,20 / 3,29 (surface-tipis), 3,06 / 3,40
  (bg-soft). `--line-strong` tetap untuk dekorasi garis bawah dan garis putus grafik.
- **Token mati dihapus:** `--ink-lawan`, `--border`, `--warn-soft`, `--green-soft`,
  `--primary`, `--primary-soft`, `--r-input`, `--shade-35`, `--shade-40`, `--shade-55`,
  `--backdrop-dialog`.
- **Target sentuh.** `.menu-akun-pemicu` 40 menjadi 44 px, `.ring-filter select` 36
  menjadi 44 px, dan sakelar tema mendapat lapisan transparan 44 px sehingga klik 12 px
  di luar kenop tetap mengubah tema tanpa mengubah ukuran visualnya. Kotak centang pilih
  transaksi tetap 18,4 px di dalam label 44 px yang menerima klik.
- **Bentuk.** `--r-bar` 4 menjadi 8 px agar batang grafik sewarna dengan kontrol lain.
  Terukur: 0 elemen beradius di bawah 8 px pada 360, 390, dan 1440 px di kelima tab.
- **Tabel.** Tinggi gulir turun dari `min(520px, 75vh)` ke `min(460px, 58vh)` dan diberi
  `scroll-margin-block-end: 5.5rem`. Pengukuran terdahulu yang melaporkan 7 sel tertutup
  nav ternyata menghitung sel yang sudah dipotong `overflow: auto`; setelah dihitung
  dengan pemotongan, 0 sel tertutup di 768, 1024, dan 1440 px.
- **Tipografi.** Inter untuk semua teks dan angka. Komentar CSS yang masih menyebut
  IBM Plex Mono diperbaiki. Angka tetap `tabular-nums`; `--f-num` menunjuk Inter.
- **Auth.** Tombol submit sudah punya teks memuat sejak awal (`Memproses...`,
  `Mengirim...`, `Menyimpan...`); yang ditambahkan hanya `aria-busy` agar pembaca layar
  menerima keadaan yang sama.
- Hasil verifikasi: `tsc --noEmit` exit 0, `eslint src` tanpa keluaran, `next build`
  Compiled successfully, snapshot 58 grup 0 selisih untuk perubahan non-motion, dan
  290 selisih hanya pada `transitionDuration`/`transitionProperty` saat motion diseragamkan.
- Service worker naik ke `v18`.

## Revisi: tarik untuk memperbarui, cincin muat ulang dimatikan, dan area aman (Des 2026)

Ponsel tidak lagi memakai muat ulang bawaan peramban. Tarikan di puncak halaman
membuka indikator sendiri yang bentuknya mengikuti loader empat lingkaran, lalu
memperbarui data akun tanpa memuat ulang halaman.

- **Cincin muat ulang bawaan.** `overscroll-behavior-y: contain` dipasang di
  `html`, `body`, `body` halaman aplikasi, dan `main#konten-utama`. Nilainya
  `contain`, bukan `none`, supaya pantulan karet iOS tetap terasa sementara
  cincin muat ulang Chrome Android tidak lagi muncul. Terukur di lima lebar:
  `getComputedStyle(document.documentElement).overscrollBehaviorY` bernilai
  `contain`.
- **Indikator tarik.** Berkas baru `pull-refresh.tsx` dan `pull-refresh.css`,
  dimuat hanya saat aplikasi siap. Bentuknya empat lingkaran dengan
  `spin988 2s linear infinite` dan keyframes apa adanya dari sumbernya; kelas
  diberi awalan `ku-` (`.ku-tarik`, `.ku-loader`, `.ku-loader-circle`), warna
  lingkaran memakai `--ink` sehingga hitam arang di tema terang dan putih gading
  di tema gelap. Kredit sumber dan lisensi MIT ada di baris pertama kedua berkas.
- **Letak dan gerak.** Pita indikator memakai `position: fixed` tepat di bawah
  header; jarak atasnya diukur dari tinggi header sungguhan (58 px di ponsel,
  60 px di desktop) dan diperbarui lewat `ResizeObserver`. Gerakan memakai
  `translate` dan `opacity`, bukan `top`, jadi tata letak tidak bergeser. Jarak
  tarik dibatasi 120 px dengan resistensi 0,55 dan ambang lepas 72 px. Pemulihan
  dan pengambilan data memakai durasi transisi 0,22 detik yang sudah ada.
- **Kapan tarikan berlaku.** Hanya saat `scrollTop` nol, hanya satu jari, tidak
  saat ada `dialog[open]`, dan tidak saat jari mulai di `input`, `textarea`,
  `select`, atau area `contenteditable`. Geseran mendatar yang lebih dominan
  dilepas agar pengguliran biasa tidak terganggu. Selama menarik ke bawah dari
  puncak, `touchmove` memanggil `preventDefault` supaya gulir bawaan tidak ikut
  bergerak; di luar kondisi itu halaman bergulir seperti biasa.
- **Data yang diperbarui.** `flushSinkron()` mengirim perubahan tertunda, lalu
  `siapkanSinkron(userId)` membaca ulang data akun, `muatSemua()` memuat state
  dari penyimpanan lokal, `render()` melukis ulang, dan `toast('Data diperbarui.')`
  memberi tanda selesai. Tidak ada `location.reload()`, jadi tab aktif, posisi
  gulir, dan sesi tetap. Bila gagal, data tidak disentuh dan pesan memakai
  `pesanError(..., 'muat')`.
- **Aksesibilitas.** Elemen teks memegang `role="status"`, `aria-live="polite"`,
  dan `aria-label="Pembaruan data"`; kalimatnya berganti dari "Tarik untuk
  memperbarui" ke "Memperbarui…" lalu kembali. Dengan
  `prefers-reduced-motion: reduce`, putaran loader dimatikan dan status dibaca
  dari teks.
- **Layar berponi.** Ekspor `viewport` di `layout.tsx` menambah
  `viewportFit: "cover"` dan `interactiveWidget: "resizes-content"`. Header
  memakai `padding-block-start: max(0.5rem, env(safe-area-inset-top))`, dan
  `scroll-padding-block-start` di halaman aplikasi disamakan menjadi
  `calc(4.5rem + env(safe-area-inset-top))`. Bilah bawah, sheet, toast, dan footer
  sudah memakai `env(safe-area-inset-bottom)` sejak sebelumnya. Halaman depan
  hanya mendapat padding atas `max(0.55rem, env(safe-area-inset-top))` pada header;
  tata letaknya tidak berubah.
- **Hasil ukur.** Lima tab di 360x640, 390x844, dan 414x896 px, dua tema, total 30
  kombinasi: 0 px geser horizontal, 0 elemen melewati tepi layar, header 58 px,
  bilah bawah 64 px, `scroll-padding-top` 72 px, padding bawah `main` 88 px,
  tabel 0 px luber. Sheet Catat menempel penuh (0 sampai lebar layar, 0 sampai
  tinggi layar) dengan 0 px luber, dan footer 0 px luber. Di 360 px label nav
  10 px dan di 390 px 11 px; kelima label utuh tanpa potong, brand 120 px utuh,
  menu akun berakhir di 344 px (360) dan 374 px (390).
- **Lebar layar.** 768, 1024, dan 1440 px, dua tema: 0 px geser pada aplikasi dan
  halaman depan, header aplikasi 60 px, header halaman depan 66 px,
  `scroll-padding-top` 72 px dan 80 px, bilah navigasi desktop tetap mengambang
  di dasar layar.
- **Uji sentuh sintetis.** Harness menembakkan `Input.dispatchTouchEvent` dari
  Chrome DevTools Protocol di viewport 390x844. Tarikan 60 px menghasilkan jarak
  33 px (opasitas 0,75) dan tidak memicu pembaruan. Tarikan 200 px menghasilkan
  110 px, `siap="true"`, lalu status `memuat` dengan teks "Memperbarui…" dan
  toast "Data diperbarui." sesudahnya. Tarikan setelah menggulir 415 px dan
  tarikan saat sheet Catat terbuka sama-sama tidak menggerakkan indikator.
- Service worker naik ke `v33`.
- **Belum terverifikasi.** Tarik untuk memperbarui hanya diuji lewat sentuhan
  sintetis di peramban desktop, bukan di PWA Android atau iOS sungguhan. Perilaku
  `overscroll-behavior-y` pada Chrome Android, pantulan karet Safari, area takik
  dengan `viewport-fit=cover`, serta getaran atau suara bawaan sistem saat
  menyegarkan belum diuji di perangkat asli. Pemilik akan mengetesnya langsung
  dari ponsel.

## Revisi: tombol Pasang Aplikasi di footer (Des 2026)

Baris tautan footer aplikasi kini memuat "Pasang Aplikasi" sehingga pengguna
tetap bisa memasang PWA walau banner bawaan Chrome tidak muncul.

- **Berkas.** `src/components/instal-pwa.tsx` dan `instal-pwa.css`. Komponen
  dipasang di baris tautan footer `aplikasi-inti.tsx`, sejajar dengan Kebijakan
  Privasi, Ketentuan Layanan, dan Panduan Suara, jadi berlaku sama di semua tab.
- **Perilaku.** `beforeinstallprompt` ditahan dengan `preventDefault()` lalu
  disimpan; klik tombol memanggil `prompt()` tepat sekali. Setelah pengguna
  menerima, tombol disembunyikan menunggu `appinstalled`; setelah menolak, tombol
  kembali dan klik berikutnya memakai petunjuk manual.
- **Tanpa prompt.** Bila peramban tidak mengirim `beforeinstallprompt`, tombol
  tetap tampil dan klik memunculkan toast: Safari iOS/iPadOS mendapat "Ketuk
  ikon Bagikan lalu pilih 'Tambah ke Layar Utama'.", peramban lain mendapat
  "Buka menu peramban, lalu pilih 'Pasang aplikasi'." Deteksi iPadOS memakai
  `MacIntel` dengan `maxTouchPoints > 1`.
- **Mode standalone.** Tombol tidak dipasang bila
  `matchMedia('(display-mode: standalone)').matches` atau
  `navigator.standalone === true` bernilai benar. Perubahan mode tampilan juga
  didengarkan lewat `matchMedia().addEventListener('change')`.
- **Keadaan tanpa setState di effect.** Peristiwa disimpan di modul di luar React
  dan dibaca lewat `useSyncExternalStore`, sehingga listener sudah terpasang saat
  modul dimuat dan aturan `react-hooks/set-state-in-effect` tetap lolos.
- **Tampilan.** Tombol memakai kelas `tautan-footer`, jadi bentuk, ketebalan,
  ukuran huruf, dan garis bawahnya sama dengan tautan sebelahnya. Ikon unduh
  0,92em memakai `currentColor`, ikut `--ink`: hitam pekat di tema terang dan
  putih gading di tema gelap. Area klik 44 px tetap dari aturan `::after` yang
  sudah ada (terukur -12,58 px di ponsel dan -11,83 px di desktop).
- **Hasil ukur.** Lima tab di 360x640, 390x844, 414x896, dan 1440x900 px, dua
  tema, total 40 kombinasi: 0 px geser horizontal, 0 elemen melewati tepi layar,
  tombol 104x19 px di ponsel dan 113x20 px di desktop, dan semua butir baris
  footer berbagi garis dasar yang sama. Di 360 px keempat tautan memakai dua
  baris (46 px) tanpa memotong teks.
- **Uji perilaku.** Harness menembakkan peristiwa sintetis: tanpa
  `beforeinstallprompt` klik menampilkan petunjuk umum; dengan user agent iPhone
  klik menampilkan petunjuk Bagikan; `beforeinstallprompt` sintetis memanggil
  `preventDefault()` dan `prompt()` satu kali lalu tombol hilang; `appinstalled`
  menyembunyikan tombol; mode standalone tidak memasang tombol sama sekali.
- **Manifest.** `/manifest.webmanifest` 200 dengan `application/manifest+json`;
  `name` dan `short_name` terisi, `start_url` `/aplikasi`, `display` `standalone`,
  ikon 192x192 dan 512x512 (termasuk maskable) tetap ada.
- Service worker naik ke `v34`.
- **Belum terverifikasi.** Tombol belum diuji pada dialog pemasangan Chrome
  Android dan Safari iOS sungguhan; skip 44 px dan posisi baris footer hanya
  diukur di peramban desktop.

## Revisi: header keamanan, pagar API, dan batas impor (Des 2026)

- **Header di `next.config.ts`.** Empat header baru untuk semua rute:
  `Content-Security-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy`,
  dan `Strict-Transport-Security`. `X-Content-Type-Options`, `Referrer-Policy`,
  dan `X-Frame-Options` tetap seperti sebelumnya.
- **CSP.** `default-src 'self'`; `connect-src 'self' https://*.supabase.co
  wss://*.supabase.co`; `script-src` dan `style-src` memakai `'unsafe-inline'`
  karena halaman dirender statis dengan bootstrap Next dan skrip tema inline;
  `frame-ancestors 'none'`; `object-src 'none'`; `base-uri` dan `form-action`
  `'self'`; `upgrade-insecure-requests`. Nonce ditunda supaya render statis dan
  cache CDN tidak hilang. Akibat yang harus disebut jujur: CSP ini memblokir
  skrip eksternal, iframe, plugin, dan kiriman ke domain asing, tetapi belum
  memblokir injeksi inline.
- **Permissions-Policy.** `microphone=(self)` dipertahankan untuk fitur suara;
  kamera, lokasi, pembayaran, USB, serial, Bluetooth, MIDI, sensor gerak,
  magnetometer, rekam layar, dan browsing-topics ditutup.
- **HSTS.** Sekarang dideklarasikan di repo, bukan hanya dari Vercel.
- **Pagar `/api/ekstrak`.** Tiga lapis sebelum parser dijalankan: asal
  permintaan harus host yang sama (tanpa Origin/Referer yang cocok ditolak 403),
  isi maksimal 2048 byte (413), dan kuota 30 permintaan per IP per 60 detik
  (429 dengan `retry-after: 60`). Isi dibaca sebagai teks lalu diurai JSON agar
  `content-length` palsu tidak bisa melewati batas.
- **Batas impor JSON.** Berkas di atas 2 MB ditolak, dan paket dengan lebih dari
  20000 baris transaksi ditolak. Batas 20000 dipilih karena paket 20001 baris
  wajar berukuran sekitar 1,9 MB, jadi batas baris tetap punya peran nyata
  sebelum batas ukuran tercapai.
- **Hasil uji lokal.** Regresi CSP di beranda, `/aplikasi` tanpa sesi, sesi
  masuk, catat transaksi, dan fitur suara: 0 pelanggaran CSP, 0 galat konsol,
  mikrofon `granted`, transaksi tersimpan. Pagar API: tanpa asal 403, asal asing
  403, asal sendiri 200, isi 60 KB dan 3 KB 413, JSON rusak 400, teks kosong
  400, 30 permintaan pertama 200 lalu 429, IP lain tetap 200. Impor: berkas
  normal memulihkan 2 catatan, berkas 3 MB ditolak dengan pesan ukuran, berkas
  20001 baris ditolak dengan pesan jumlah baris.
- **Belum terverifikasi.** Pergantian token Supabase, Realtime, dan unggah
  berkas lewat Supabase Storage tidak diuji di bawah CSP ini; aplikasi tidak
  memakai Storage, dan token diperbarui lewat REST ke domain Supabase yang sudah
  diizinkan. CSRF tidak berlaku karena autentikasi memakai bearer token, bukan
  cookie, jadi jangan menambah auth berbasis cookie tanpa meninjau ulang.

## Revisi: dialog Panduan Instal dan versi sw.js 35 (Des 2026)

- **Perilaku tombol.** `beforeinstallprompt` tersedia: klik memicu dialog
  instalasi bawaan Chrome, Panduan Instal tidak dibuka. Tidak tersedia: klik
  membuka dialog Panduan Instal, bukan toast singkat. Toast hanya dipakai bila
  `prompt()` melempar galat; tombol tetap ada setelah pilihan dibatalkan.
- **Bentuk dialog.** Satu `<dialog>` dengan judul, subjudul, dua daftar
  bernomor (Android Chrome dan iPhone/iPad Safari), catatan keamanan, dan
  tombol Tutup. Semua bentuk dasar (lebar, padding, sheet di ponsel, backdrop,
  animasi) diwarisi dari aturan `dialog` di `aplikasi.css`, jadi tidak ada
  dialog kedua yang gayanya menyimpang. `aria-haspopup="dialog"` hanya dipasang
  saat tombol benar-benar membuka dialog; kalau prompt tersedia, tombol tidak
  menjanjikan dialog.
- **Catatan keamanan** memakai `--accent-soft`, bukan warna peringatan, karena
  isinya menenangkan.
- **Hasil ukur.** 360x780, 390x844, dan 1440x900 px, tema terang dan gelap:
  dialog terbuka, 0 px gulir horizontal, 0 elemen melewati tepi dialog, 0 teks
  terpotong, tombol Tutup 48 px di semua lebar, isi dialog tidak perlu digulir
  (716 px dari 780 px di 360, 531 px di desktop). Kontras 18,23:1 (terang) dan
  12,96:1 (gelap) untuk catatan; subjudul 6,75:1 dan 6,91:1. Esc dan tombol
  Tutup sama-sama menutup dialog. 0 pelanggaran CSP.
- **Uji perilaku.** `beforeinstallprompt` sintetis: `preventDefault()` dipanggil,
  `prompt()` terpanggil tepat satu kali, Panduan Instal tetap tertutup.
- **Batas uji.** Klik di harness harus menunggu hidrasi selesai; klik sebelum
  hidrasi tidak membuka apa pun, sama seperti tombol React lain di halaman ini.
  Dialog belum dicoba pada dialog pemasangan Chrome Android dan Safari iOS
  sungguhan.
- Service worker naik ke `v35`. Pesan beranda yang menyebut pasang opsional
  lewat menu browser tetap berlaku; panduan itu kini juga ada di dalam aplikasi.

## Revisi: sesi wajib di /api/ekstrak, RLS kuota, logout bersih, dan CSP nonce (Des 2026)

- **/api/ekstrak wajib sesi.** `src/lib/verifikasi-sesi.ts` membaca
  `Authorization: Bearer`, lalu memanggil `auth.getUser(token)` dengan klien
  Supabase tanpa sesi tersimpan. Tanpa token atau token tidak sah, jawabannya
  `401`. Klien di `logic/aplikasi.ts` mengambil token lewat `auth.getSession()`
  dan melewati panggilan bila belum masuk, sehingga parser di perangkat tetap
  menjadi hasil di layar.
- **Kuota persisten.** `public.ekstrak_kuota` menyimpan satu baris per pengguna
  per jendela 60 detik; hanya fungsi `naikkan_ekstrak` yang boleh menyentuhnya.
  Batas per pengguna 60 per menit, batas kasar per IP 60 per menit sebagai
  penahan sebelum verifikasi. Bila fungsi belum dipasang di database (kode
  `PGRST202`), permintaan diizinkan dengan kuota IP saja; galat database lain
  tetap ditolak `503`.
- **Logout bersih.** `bersihkanSesi()` menghentikan antrean kirim, menghapus
  seluruh kunci data aplikasi, dan mengosongkan `sessionStorage`. Singleton
  `data` dikosongkan lewat `kosongkanData()`, nama panggilan di state di-reset.
  Snapshot terakhir dikirim sebelum `signOut`, bukan sesudahnya, supaya RLS
  masih menerima `upsert` dan perubahan terakhir tidak hilang.
- **CSP nonce.** Skrip tema pindah ke `public/tema.js`, dimuat lewat
  `beforeInteractive`, jadi tidak ada lagi skrip inline di layout.
  `src/proxy.ts` menerbitkan nonce untuk `/aplikasi` saja dengan
  `script-src 'self' 'nonce-…' 'strict-dynamic'`. `style-src` tetap memuat
  `'unsafe-inline'` karena React menulis atribut `style`.
- **Kenapa bukan Report-Only.** Next hanya menyisipkan nonce saat header
  `Content-Security-Policy` ditegakkan. Bila kebijakan ketat dikirim sebagai
  `-Report-Only`, tidak satu pun tag skrip diberi nonce dan laporannya berisi
  pelanggaran palsu. Uji coba dilakukan di pratinjau lokal dengan penegakan
  penuh; hasilnya nol pelanggaran, jadi kebijakan ditegakkan langsung.
- **Shell statis vs nonce.** Pada percobaan pertama, `/aplikasi` tetap punya
  shell statis sehingga 7 dari 18 tag skrip tidak menerima nonce. Segmen ini
  kini memakai `instant = false` dan membaca `headers()` di tingkat halaman,
  sehingga render sepenuhnya saat permintaan dan semua tag skrip ber-nonce.
  Halaman `/`, `/privasi`, dan `/syarat` tetap statis dan tetap di-cache.
- **Hasil ukur lokal** (`next start`, harness `puppeteer-core`): 18 dari 18 tag
  skrip ber-nonce di `/aplikasi`, 0 pelanggaran CSP di beranda maupun aplikasi,
  0 galat konsol. Tema tersimpan terbaca sebelum lukis (`dark`) di beranda.
  Font `next/font` termuat (`Inter`). Transaksi tersimpan, mikrofon `granted`,
  logout menyisakan 0 kunci aplikasi dan 0 kunci sesi, `sessionStorage` kosong,
  preferensi tema tetap. API: tanpa token `401`, token palsu `401`.
- **Batas uji.** RPC kuota di database produksi belum dipasang saat revisi ini;
  `supabase/schema.sql` harus dijalankan di SQL Editor agar kuota per pengguna
  benar-benar aktif. `/aplikasi` kini dirender per permintaan, jadi tidak lagi
  di-cache CDN; halaman pemasaran tidak terpengaruh. Service worker naik ke
  `v36`.

## Revisi: token kedaluwarsa pada /api/ekstrak dilayani ulang sebelum dikirim (Des 2026)

- **Gejala.** Fitur suara di produksi, dalam keadaan sudah masuk, menulis
  `POST /api/ekstrak 401` di konsol. Kode lokal tidak salah: bundle produksi
  memang sudah berisi `authorization: "Bearer " + token` dari
  `auth.getSession()`, dan handler memverifikasi token yang sama.
- **Akar.** `getSession()` mengembalikan token tersimpan apa adanya. Setelah
  komputer tidur atau tab lama dibuka ulang, pengambilan di awal sudah lewat,
  pengatur waktu penyegaran tidak berjalan, dan token yang dilewatkan bisa
  kedaluwarsa walau pengguna masih terlihat masuk. Supabase menolaknya 401.
- **Perbaikan klien** (`logic/aplikasi.ts`). Sisa usia token dihitung; bila di
  bawah 30 detik, `refreshSession()` dipanggil dulu. Penyegaran yang gagal
  berarti sesi memang tidak sah: panggilan dilewati, bukan dikirim memakai
  token lama hanya supaya mencetak 401 di konsol.
- **Perbaikan server** (`lib/verifikasi-sesi.ts`). Penolakan auth (401/403)
  dipisah dari gangguan layanan (batas waktu, 5xx, jeputan jaringan). Token
  yang benar-benar ditolak tetap 401; gangguan layanan sekarang 503, supaya
  pengguna yang sudah masuk tidak disapa "silakan masuk" saat Supabase gagap.
- **Bukti kontrak** (mock Supabase Auth lokal di 127.0.0.1:4331, route lokal
  dengan `NEXT_PUBLIC_SUPABASE_URL` tiruan hanya saat build lokal): token sah
  `200` dengan hasil parser lengkap, tanpa token `401`, token sampah `401`,
  layanan auth dimatikan (503) terhadap token sah `503`, layanan pulih `200`.
- **Regresi peramban tetap lulus**: 0 pelanggaran CSP, 0 galat konsol, font
  termuat, transaksi tersimpan, mikrofon `granted`, logout bersih (0 kunci
  aplikasi, `sessionStorage` kosong), API `401`/`401`.
- **Batas uji.** Alur token di halaman produksi memakai Supabase sebenarnya;
  kelulusan di sini membuktikan kontrak protokol, bukan perangkat pengguna.
  Service worker naik ke `v37`.

## Revisi: tautan Pasang Aplikasi mengunduh APK dari GitHub Releases (Des 2026)

- **Konfigurasi terpusat.** `src/config/app-release.ts` memuat `apkUrl`,
  `version`, `fileSize`, dan `updatedAt`. Komentar di atas `apkUrl` menjelaskan
  bentuk tautan unduhan langsung (`releases/download/<tag>/<berkas>.apk`),
  bukan halaman rilis, dan cara menyalinnya dari GitHub. Tautan wajib
  berawalan `https://`; selain itu footer tidak memakainya.
- **Perilaku footer.** Bila `apkUrl` terisi: elemen berubah dari
  `<button>` menjadi `<a download>` ke berkas APK, dengan kelas, ikon, label,
  posisi, dan gaya yang sama; keterangan versi/ukuran/tanggal menempel pada
  `title` dan `aria-label`, bukan pada tampilan teks. Bila `apkUrl` kosong:
  perilaku lama dipertahankan sebagai jembatan (prompt PWA bila tersedia,
  kalau tidak, dialog Panduan Instal) supaya tidak ada tautan mati.
- **Yang tidak berubah.** CSP, RLS, manifest, dan perilaku PWA lain tetap;
  atribut `download` untuk lintas domain tetap dipasang, hanya saja GitHub
  yang menegakkan unduhan lewat header `attachment` pada berkas rilis.
- **Hasil ukur lokal** (harness `puppeteer-core`, 1440x900 dan 360x780, tema
  terang dan gelap): kedua cabang tampil di footer tepat setelah pemisah
  di kanan Panduan Suara; warna `--ink`, bobot 600, garis bawah sama dengan
  versi tombol; `celahGulir` 0 px; 0 galat konsol. Cabang APK: `href` benar,
  atribut `download` ada. Service worker naik ke `v38`.
- **Menunggu pemilik.** Unggah `.apk` di GitHub Releases lalu isi `apkUrl`
  (dan `updatedAt`) di `src/config/app-release.ts`, deploy ulang.

## Revisi: APK Android v1.0.0 dibungkus otomatis, rilis GitHub, footer unduh aktif (Des 2026)

- **Pembungkusan otomatis.** `scripts/bungkus-apk.mjs` mengirim manifest dan
  ikon produksi ke layanan cloud PWABuilder (mesin Bubblewrap milik
  pwabuilder.com); satu permintaan menghasilkan APK ter-signing 997 KB, AAB,
  `assetlinks.json`, dan `signing.keystore`. Slider semua keluaran jatuh di
  `apk/` yang diabaikan git, jadi keystore dan sandi tidak pernah ikut
  commit. Tidak ada dependensi npm baru dan kode web tidak tersentuh.
- **Digital Asset Links.** `public/.well-known/assetlinks.json` memuat
  sidik jari SHA-256 dari kunci rilis untuk packageId `app.kelolauang`.
  Setelah terdeploy, TWA terbuka layar penuh tanpa bilah alamat.
- **Rilis GitHub.** Tag `v1.0.0` memuat `kelola-uang-1.0.0.apk`
  (997.142 byte). `apkUrl` di `src/config/app-release.ts` menunjuk ke berkas
  unduhan langsung, sehingga cabang tautan unduhan di footer aktif.
- **Hasil ukur.** Bungkus 163 detik di cloud; footer menampilkan tautan
  unduhan dengan keterangan versi 1.0.0, plus 1 MB, tanggal unggah;
  rilis terpulihkan lewat `gh release create`; produksi melayani
  `/.well-known/assetlinks.json` dan berkas APK dengan header unduhan.
  Service worker naik ke `v39`.
- **Tugas pemilik.** Salin `apk/rilis/signing.keystore` dan sandi di
  `apk/kunci-signing.txt` ke penyimpanan aman di luar komputer ini. Tanpa
  keduanya, APK versi berikutnya tidak bisa ditugaskan sebagai pembaruan.






## Revisi: bilah status dinamis, sapaan waktu, footer dua baris rapi (Des 2026)

- **theme-color menyamai tema tersimpan sejak sebelum lukis.** `tema.js`
  kini menulis warna ke kedua `meta[name="theme-color"]` saat dipasangnya
  tema manual (dulu baru disamakan `ThemeToggle` setelah hidrasi), jadi
  bilah status Android tidak lagi menampakkan strip warna berbeda di
  paling atas layar ketika tema manual berlawanan dengan tema sistem.
  Nilai tetap #FAFAFA / #101012, persis `--ground` yang dipakai header.
  `viewportFit: "cover"` dan padding `max(0.5rem, env(safe-area-inset-top))`
  pada kedua header sudah benar; tidak diubah.
- **Sapaan waktu di tab Ringkasan.** `sapa-waktu.tsx` menyapa di atas
  label Saldo mengikuti jam lokal perangkat (masih terjaga melek
  pagi-pagi buta, subuh yang tenang, pagi, siang, sore, malam) memakai
  kata pertama nama akun, kalimat umum bila nama kosong. Gaya `0.95rem`
  (15,2 px) medium dengan token `--sapa` (#46464C / #C4C4CC) yang lebih
  tegas daripada `--muted`; disegarkan tiap menit; tidak menggeser tata
  letak apa pun selain tingginya sendiri.
- **Footer flex-wrap rapi.** Pemisah "·" disembunyikan di lebar ≤543px
  yang pasti memaksakan pindah baris; jarak antar tautan diambil alih
  `column-gap: 1rem` dan antar baris `row-gap: 0.45rem`. Di 360-400px
  baris kini patah menjadi "Kebijakan Privasi  Ketentuan Layanan
  Panduan Suara" lalu "Pasang Aplikasi" tanpa titik gantung. Layar lebar
  tetap satu baris berpemisah persis seperti sebelumnya.
