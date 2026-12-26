/* Catatan suara: kalimat bahasa Indonesia diubah menjadi isian transaksi.
   Parser di sini murni (tanpa DOM) supaya bisa diuji terpisah; pembungkus
   Web Speech API hanya dibuat saat tombol suara benar-benar dipakai. */

import type { NamaAkun } from './tipe';

export interface HasilSuara {
  jenis?: 'masuk' | 'keluar' | 'transfer';
  jumlah?: number;
  keterangan?: string;
  kategori?: string;
  akun?: NamaAkun;
  dari?: NamaAkun;
  ke?: NamaAkun;
  /* Kata cara bayar yang benar-benar terdengar ("qris", "debit bca", "gopay").
     Dipakai untuk balasan singkat, bukan untuk disimpan. */
  metode?: string;
  /* Benar kalau cara bayarnya QRIS tapi dompet atau bank sumbernya tidak
     disebut. Akun belum dipilih; pratinjau meminta pengguna menentukan. */
  perluKonfirmasi?: boolean;
  /* Tanggal YYYY-MM-DD kalau kalimat menyebut waktu ("kemarin", "3 hari
     lalu"). Kosong berarti hari ini, dan pemanggil yang mengisinya. */
  tanggal?: string;
}

/* ---------- Angka: digit, satuan, dan kata bilangan ---------- */

const NILAI_KECIL: Record<string, number> = {
  satu: 1, dua: 2, tiga: 3, empat: 4, lima: 5,
  enam: 6, tujuh: 7, delapan: 8, sembilan: 9,
};

const SKALA: Record<string, number> = {
  ribu: 1e3, rb: 1e3, k: 1e3,
  juta: 1e6, jt: 1e6,
  miliar: 1e9, milyar: 1e9,
};

type BagianAngka =
  | { tipe: 'nilai'; angka: number }
  | { tipe: 'kali'; angka: number }
  | { tipe: 'belas' }
  | { tipe: 'skala'; angka: number };

function bagianAngka(kata: string): BagianAngka | null {
  /* Pengenal suara hampir selalu menutup kalimat dengan titik, sehingga token
     bisa berbentuk "15.000." atau "25.000,". Pemisah di ujung bukan bagian
     angka, jadi dibuang dulu sebelum dicocokkan. */
  const bersih = kata.replace(/^[.,]+|[.,]+$/g, '');
  if (!bersih) return null;
  const m = /^(\d+(?:[.,]\d+)*)(rb|ribu|k|jt|juta|miliar|milyar)?$/.exec(bersih);
  if (m) {
    const dasar = bacaDigit(m[1]);
    if (dasar === null) return null;
    const satuan = m[2];
    if (!satuan) return { tipe: 'nilai', angka: dasar };
    return { tipe: 'skala', angka: dasar * SKALA[satuan] };
  }
  if (bersih === 'puluh') return { tipe: 'kali', angka: 10 };
  if (bersih === 'ratus') return { tipe: 'kali', angka: 100 };
  if (bersih === 'belas') return { tipe: 'belas' };
  if (bersih === 'seratus') return { tipe: 'nilai', angka: 100 };
  if (bersih === 'sepuluh') return { tipe: 'nilai', angka: 10 };
  if (bersih === 'sebelas') return { tipe: 'nilai', angka: 11 };
  if (bersih === 'seribu') return { tipe: 'skala', angka: 1e3 };
  if (bersih === 'sejuta') return { tipe: 'skala', angka: 1e6 };
  const kecil = NILAI_KECIL[bersih];
  if (kecil) return { tipe: 'nilai', angka: kecil };
  const skala = SKALA[bersih];
  if (skala) return { tipe: 'skala', angka: skala };
  return null;
}

/* "25.000" dan "1,5" harus terbaca berbeda: pemisah ribuan dibuang, koma
   pendek diperlakukan sebagai desimal. */
function bacaDigit(teks: string): number | null {
  const bagian = teks.split(/[.,]/);
  if (bagian.some((b) => b === '')) return null;
  let angka: number;
  if (bagian.length === 1) {
    angka = Number(bagian[0]);
  } else if (bagian.length > 2 || bagian[bagian.length - 1].length === 3) {
    angka = Number(bagian.join(''));
  } else {
    angka = Number(bagian[0] + '.' + bagian.slice(1).join(''));
  }
  return Number.isFinite(angka) && angka > 0 ? angka : null;
}

interface Segmen {
  nilai: number;
  mulai: number;
  akhir: number;
}

function bacaSegmen(kata: string[], mulai: number, lewati?: Set<number>): Segmen | null {
  let sub = 0;
  let grup = 0;
  let total = 0;
  let i = mulai;
  for (; i < kata.length; i++) {
    /* Kata tanggal ("3 hari lalu") tidak boleh ikut menjadi angka nominal. */
    if (lewati && lewati.has(i)) break;
    const b = bagianAngka(kata[i]);
    if (!b) break;
    if (b.tipe === 'nilai') sub += b.angka;
    else if (b.tipe === 'kali') sub = (sub || 1) * b.angka;
    else if (b.tipe === 'belas') sub = (sub || 1) + 10;
    else {
      grup += sub;
      total += (grup || 1) * b.angka;
      grup = 0;
      sub = 0;
    }
  }
  total += grup + sub;
  if (i === mulai || total <= 0) return null;
  return { nilai: total, mulai, akhir: i };
}

/* ---------- Jenis, kategori, akun ---------- */

const POLA_TRANSFER = /\b(transfer|pindahkan|pindah dana|kirim dana|tarik tunai|tarik atm|top up|topup|isi saldo)\b/;
const POLA_MASUK = /\b(gaji|pemasukan|penghasilan|terima|menerima|dapat|dapet|bonus|thr|honor|jual|jualan|laku|masuk|masukin|angpao|angpau|hadiah)\b/;

/* "Bayar pakai transfer" dan "bayar qris" menyebut cara bayar, bukan perintah
   memindahkan dana. Kalimat belanja seperti itu tetap pengeluaran, bukan
   transfer. */
const POLA_CARA_BAYAR = /\b(bayar|dibayar|bayarin|pakai|pake|dengan|lewat|via|menggunakan)\s+(transfer|qris|kris|qr|kyu\s?ris)\b/;
const POLA_BELANJA = /\b(beli|membeli|bayar|dibayar|bayarin|jajan|pesan|pesen|makan|minum|belanja|pulsa|beli pulsa)\b/;

/* Kata "transfer" yang hanya menyebut jalur uang masuk. Kalau kalimatnya juga
   menyebut sumber pemasukan ("gaji masuk 2 juta transfer BCA"), itu bukan
   perintah memindahkan dana, melainkan cara uangnya diterima. Bedanya dengan
   "transfer masuk 500 ribu": di situ tidak ada sumber pemasukan, jadi tetap
   dihitung sebagai transfer. */
const POLA_TRANSFER_KATA = /\b(transfer|tf)\b/;
const POLA_SUMBER_MASUK = /\b(gaji|gajian|bonus|thr|honor|honorarium|penghasilan|jual|jualan|laku|hadiah|angpao|angpau)\b/;

/* Sumber dana yang sering diucapkan beserta ejaan hasil pengenalan suara di
   ponsel. "Qris" bisa keluar sebagai "kris", "kyu ris", atau "q r". Setiap
   sumber langsung menunjuk akun yang dipakai menyimpan; tidak ada yang jatuh
   ke Tunai hanya karena namanya belum dikenal. */
interface SumberDana {
  /* Label yang dipakai di balasan singkat. */
  label: string;
  akun: NamaAkun;
  /* Nama merek yang dipertahankan di keterangan karena akun hanya menyimpan
     kelompoknya ("E-Wallet"), bukan nama dompetnya. */
  merek?: string;
  pola: RegExp;
}

/* Dompet digital dicoba lebih dulu: "qris dana" mengikuti DANA, bukan QRIS. */
const SUMBER_DOMPET: SumberDana[] = [
  { label: 'GoPay', akun: 'E-Wallet', merek: 'GoPay', pola: /\b(gopay|gopey|go\s?pay|gojek\s?pay)\b/ },
  { label: 'OVO', akun: 'E-Wallet', merek: 'OVO', pola: /\b(ovo)\b/ },
  { label: 'DANA', akun: 'E-Wallet', merek: 'DANA', pola: /\b(dana)\b/ },
  { label: 'ShopeePay', akun: 'E-Wallet', merek: 'ShopeePay', pola: /\b(shopeepay|shopee\s?pay|shopepay|spay)\b/ },
  { label: 'LinkAja', akun: 'E-Wallet', merek: 'LinkAja', pola: /\b(linkaja|link\s?aja)\b/ },
  /* "e wallet" tanpa merek tetap akun E-Wallet, tapi tidak ada nama yang
     perlu disimpan di keterangan. */
  { label: 'dompet digital', akun: 'E-Wallet', pola: /\b(e-?\s?wallet|ewalet|ewelet|iwallet|dompet digital|dompet online)\b/ },
];

/* Merek aplikasi bank ikut dikenali karena orang menyebut aplikasinya, bukan
   nama banknya: "bayar pakai brimo" atau "transfer lewat livin". */
const SUMBER_BANK: SumberDana[] = [
  { label: 'BCA', akun: 'Bank', pola: /\b(bca|bank\s?bca|bca\s?mobile|my\s?bca|mybca|bca\s?digital)\b/ },
  { label: 'Mandiri', akun: 'Bank', pola: /\b(mandiri|bank\s?mandiri|livin|livin\s?mandiri|mandiri\s?online)\b/ },
  { label: 'BRI', akun: 'Bank', pola: /\b(bri|bank\s?bri|brimo|bri\s?mobile)\b/ },
  { label: 'BNI', akun: 'Bank', pola: /\b(bni|bank\s?bni|bni\s?mobile)\b/ },
  { label: 'BSI', akun: 'Bank', pola: /\b(bsi|bank\s?bsi|bsi\s?mobile)\b/ },
  { label: 'BJB', akun: 'Bank', pola: /\b(bjb|bank\s?bjb)\b/ },
  { label: 'Jago', akun: 'Bank', pola: /\b(jago|bank\s?jago)\b/ },
  { label: 'SeaBank', akun: 'Bank', pola: /\b(seabank|sea\s?bank)\b/ },
  { label: 'kartu debit', akun: 'Bank', pola: /\b(kartu\s?debit)\b/ },
  { label: 'debit', akun: 'Bank', pola: /\b(debit)\b/ },
  { label: 'kartu kredit', akun: 'Bank', pola: /\b(kartu\s?kredit)\b/ },
  { label: 'transfer', akun: 'Bank', pola: /\b(transfer|tf)\b/ },
  { label: 'rekening bank', akun: 'Bank', pola: /\b(bank|rekening|atm|tabungan|m-?banking|mobile\s?banking|internet\s?banking|ibanking)\b/ },
];

/* QRIS hanya cara bayar, bukan akun. Tanpa dompet atau bank yang disebut,
   sumber dananya tidak bisa dipastikan dan pengguna diminta memilih. */
const POLA_QRIS = /\b(qris|kris|kyu\s?ris|quris|q-?r\s?is|qr\s?code|q\s?r)\b/;

interface SumberTerdengar {
  metode?: string;
  akun?: NamaAkun;
  merek?: string;
  /* Benar kalau kalimat menyebut QRIS tanpa dompet atau bank sumbernya. */
  perluKonfirmasi?: boolean;
}

function sumberTerdengar(bersih: string): SumberTerdengar {
  const dompet = SUMBER_DOMPET.find(function (s) { return s.pola.test(bersih); });
  if (dompet) return { metode: dompet.label, akun: dompet.akun, merek: dompet.merek };
  const bank = SUMBER_BANK.find(function (s) { return s.pola.test(bersih); });
  if (bank) return { metode: bank.label, akun: bank.akun };
  if (POLA_QRIS.test(bersih)) return { metode: 'QRIS', perluKonfirmasi: true };
  return {};
}

const POLA_KATEGORI: Array<[string, RegExp]> = [
  ['Makanan & Minuman', /\b(makan|makanan|minum|minuman|kopi|teh|susu|nasi|bakso|mie|mi|ayam|sate|jajan|sarapan|siang|malam|resto|restoran|warung|kafe|cafe|kue|roti|buah|sayur|gofood|grabfood|shopeefood|snack|es|jus)\b/],
  ['Transportasi', /\b(bensin|bbm|transport|transportasi|ojek|ojol|gojek|grab|taksi|taxi|kereta|bus|angkot|parkir|tol|servis|service|tiket|pesawat|kapal)\b/],
  ['Tagihan & Utilitas', /\b(listrik|token|pln|air|pdam|pulsa|paket data|internet|wifi|indihome|tagihan|iuran|sewa|kos|kontrakan|sampah)\b/],
  ['Kesehatan', /\b(obat|dokter|rumah sakit|apotek|apotik|kesehatan|klinik|periksa|vitamin|masker|gym|olahraga)\b/],
  ['Pendidikan', /\b(sekolah|kuliah|kursus|les|buku|pendidikan|uang gedung|spp|seragam|alat tulis|seminar|pelatihan)\b/],
  ['Hiburan', /\b(nonton|bioskop|film|konser|game|gim|hiburan|netflix|spotify|youtube|langganan|liburan|wisata|rekreasi)\b/],
  ['Belanja', /\b(belanja|baju|celana|sepatu|tas|perabot|perabotan|elektronik|beli|pakaian|skincare|kosmetik)\b/],
];

const POLA_KATEGORI_MASUK: Array<[string, RegExp]> = [
  ['Gaji', /\b(gaji|upah|honor|thr|tunjangan|penghasilan)\b/],
  ['Bonus', /\b(bonus|komisi|insentif|dividen|bunga)\b/],
  ['Usaha', /\b(jual|jualan|dagang|usaha|omzet|untung|laba|order|pesanan)\b/],
  ['Hadiah', /\b(hadiah|dikasih|diberi|angpao|angpau|warisan)\b/],
];

/* Nama akun dicocokkan tanpa spasi dan tanda hubung karena pengenal suara di
   ponsel sering memecah "e-wallet" menjadi "e wallet" atau menuliskannya
   "e walet", sedangkan di desktop keluar sebagai satu kata. QRIS tidak ada di
   sini: QRIS hanya cara bayar, bukan sumber dana. */
const POLA_AKUN: Array<[NamaAkun, RegExp]> = [
  ['Tunai', /^(tunai|cash|dompet|dompetfisik|uangfisik|duitfisik|uangcash)$/],
  ['Bank', /^(bank|rekening|atm|bca|bcamobile|mybca|bri|brimo|brimobile|bni|bnimobile|mandiri|mandirimobile|livin|livinmandiri|bjb|bsi|bsimobile|jago|jagomobile|seabank|debit|kartudebit|kartukredit|tabungan|mbanking|mobilebanking|internetbanking|ibanking|transfer|tf)$/],
  ['E-Wallet', /^(ewallet|ewalet|ewelet|iwallet|walet|gopay|gopey|ovo|dana|shopeepay|shopepay|spay|linkaja|dompetdigital|dompetonline)$/],
];

/* Kata cara bayar yang tidak menyebut akun ("bayar pakai qris"). Dibuang dari
   keterangan bersama kata sambung di depannya, tapi tidak ikut menentukan
   sumber dana. */
const POLA_CARA_TANPA_AKUN = /^(qris|kris|qrisqris|kyuris|quris|qr)$/;

/* Kata yang tidak perlu ikut menjadi keterangan. */
const KATA_ABAIKAN = /^(catat|catatkan|tambah|tambahkan|input|masukkan|pengeluaran|pemasukan|transaksi|sebesar|seharga|senilai|nominal|rupiah|rp|dong|ya|nih|sih|aja|saja|pakai|pake|via|lewat|menggunakan|dengan)$/;

function akunPada(kata: string): NamaAkun | null {
  const rapat = kata.replace(/[^a-z0-9]/g, '');
  if (!rapat) return null;
  for (const [nama, pola] of POLA_AKUN) if (pola.test(rapat)) return nama;
  return null;
}

interface SebutanAkun {
  nama: NamaAkun;
  mulai: number;
  akhir: number;
}

/* Frasa terpanjang dicoba lebih dulu supaya "dompet digital" tidak terbaca
   sebagai "dompet" lalu menyisakan kata "digital" di keterangan. */
function akunDalam(kata: string[]): SebutanAkun[] {
  const hasil: SebutanAkun[] = [];
  for (let i = 0; i < kata.length; i++) {
    let nama: NamaAkun | null = null;
    let panjang = 0;
    for (let n = Math.min(3, kata.length - i); n >= 1; n--) {
      const cocok = akunPada(kata.slice(i, i + n).join(''));
      if (cocok) {
        nama = cocok;
        panjang = n;
        break;
      }
    }
    if (nama) {
      hasil.push({ nama, mulai: i, akhir: i + panjang });
      i += panjang - 1;
    }
  }
  return hasil;
}

function akunBerbeda(nama: NamaAkun): NamaAkun {
  return nama === 'Tunai' ? 'Bank' : 'Tunai';
}

/* ---------- Tanggal dari ucapan ---------- */

const BULAN_ID: Record<string, number> = {
  januari: 0, februari: 1, maret: 2, april: 3, mei: 4, juni: 5,
  juli: 6, agustus: 7, september: 8, oktober: 9, november: 10, desember: 11,
};

/* Tanggal lokal (bukan UTC) sebagai YYYY-MM-DD. Hitungan hari memakai tengah
   hari supaya perubahan zona waktu tidak menggeser satu hari. */
function keYMD(d: Date): string {
  const th = d.getFullYear();
  const bl = String(d.getMonth() + 1).padStart(2, '0');
  const tg = String(d.getDate()).padStart(2, '0');
  return th + '-' + bl + '-' + tg;
}

function geserHari(mundur: number): string {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() - mundur);
  return keYMD(d);
}

/* Rentang kata yang dipakai sebagai tanggal, dalam indeks kata (bukan huruf).
   Nominal yang menempel pada "3 hari lalu" tidak boleh ikut terhitung sebagai
   jumlah uang. */
export interface RentangTanggal {
  tanggal: string;
  /* Indeks kata pertama dan sesudah kata terakhir. */
  mulai: number;
  akhir: number;
}

/* Rentang karakter diubah menjadi rentang kata dengan menghitung spasi. */
function keRentangKata(teks: string, mulaiHuruf: number, akhirHuruf: number): { mulai: number; akhir: number } {
  const sebelum = teks.slice(0, mulaiHuruf).trim();
  const mulai = sebelum ? sebelum.split(/\s+/).length : 0;
  const potongan = teks.slice(mulaiHuruf, akhirHuruf).trim();
  const panjang = potongan ? potongan.split(/\s+/).length : 0;
  return { mulai, akhir: mulai + panjang };
}

/* Tanggal hanya diisi kalau kalimat benar-benar menyebutnya. Kalau tidak,
   dibiarkan kosong dan pemanggil memakai hari ini, supaya angka yang tidak
   diucapkan tidak pernah muncul. */
export function tanggalDariUcapan(teks: string): string | undefined {
  const r = rentangTanggal(teks);
  return r ? r.tanggal : undefined;
}

export function rentangTanggal(teks: string): RentangTanggal | null {
  const t = teks.toLowerCase();
  const trov = t.match(/\b(kemarin|kemaren|kmrn|hari ini|tadi|barusan|baru saja)\b/);
  if (trov) {
    const hariIni = /^(hari ini|tadi|barusan|baru saja)$/.test(trov[1]);
    const k = keRentangKata(t, trov.index!, trov.index! + trov[0].length);
    return { tanggal: geserHari(hariIni ? 0 : 1), mulai: k.mulai, akhir: k.akhir };
  }

  const mundur = t.match(/\b(\d{1,2})\s*hari\s*(yang\s*)?(lalu|kemarin)\b/);
  if (mundur) {
    const k = keRentangKata(t, mundur.index!, mundur.index! + mundur[0].length);
    return { tanggal: geserHari(Math.min(31, Number(mundur[1]))), mulai: k.mulai, akhir: k.akhir };
  }

  const maju = t.match(/\b(\d{1,2})\s*hari\s*(yang\s*)?(lagi|kedepan|ke depan)\b/);
  if (maju) {
    const k = keRentangKata(t, maju.index!, maju.index! + maju[0].length);
    return { tanggal: geserHari(-Math.min(31, Number(maju[1]))), mulai: k.mulai, akhir: k.akhir };
  }

  /* "tanggal 12 desember" atau "12 desember". Tahun dipakai kalau disebut. */
  const nyebut = t.match(/\b(?:tanggal\s*)?(\d{1,2})\s+(januari|februari|maret|april|mei|juni|juli|agustus|september|oktober|november|desember)(?:\s+(\d{4}))?\b/);
  if (nyebut) {
    const tgl = Number(nyebut[1]);
    const bln = BULAN_ID[nyebut[2]];
    const tahun = nyebut[3] ? Number(nyebut[3]) : new Date().getFullYear();
    if (tgl >= 1 && tgl <= 31) {
      const d = new Date(tahun, bln, tgl, 12, 0, 0, 0);
      if (d.getMonth() === bln) {
        const k = keRentangKata(t, nyebut.index!, nyebut.index! + nyebut[0].length);
        return { tanggal: keYMD(d), mulai: k.mulai, akhir: k.akhir };
      }
    }
  }

  return null;
}

/* ---------- Parser utama ---------- */

export function parseTransaksi(teks: string, jenisBawaan: 'masuk' | 'keluar' = 'keluar'): HasilSuara {
  const bersih = teks
    .toLowerCase()
    /* "Rp" yang menempel ke angka ("rp15.000") dibuang. Kalau berdiri sendiri,
       kata itu dibiarkan utuh supaya jumlah kata tetap sama dengan teks asli
       dan keterangan tidak bergeser satu kata. */
    .replace(/\brp\.?(?=\d)/g, ' ')
    .replace(/[^a-z0-9.,\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!bersih) return {};

  const asli = teks.trim().split(/\s+/);
  const kata = bersih.split(' ');
  const hasil: HasilSuara = {};

  /* Sumber dana yang terdengar, untuk balasan singkat dan akun. Deteksinya
     tidak mengubah jenis transaksi; hanya sumber yang disebutkan pengguna.
     QRIS tanpa dompet atau bank ditandai butuh konfirmasi, bukan ditebak. */
  const sumber = sumberTerdengar(bersih);
  if (sumber.metode) hasil.metode = sumber.metode;
  if (sumber.perluKonfirmasi) hasil.perluKonfirmasi = true;

  /* Tanggal hanya diisi kalau disebut. "kemarin" dan "3 hari lalu" dihitung;
     selain itu pemanggil memakai hari ini. Rentangnya dihitung pada `bersih`
     supaya indeks katanya sejajar dengan `kata`. */
  const rentang = rentangTanggal(bersih);
  if (rentang) hasil.tanggal = rentang.tanggal;
  const kataTanggal = new Set<number>();
  if (rentang) for (let i = rentang.mulai; i < rentang.akhir; i++) kataTanggal.add(i);

  /* Jenis. Transfer menang atas pemasukan karena "transfer masuk" tetap transfer.
     Kalau kalimat tidak menyebut arah sama sekali, arah pilihan pengguna yang
     dipakai (misalnya "gaji lima juta" saat arah Pemasukan aktif). Kalimat
     belanja yang menyebut cara bayar ("bayar pakai transfer", "bayar qris")
     tetap pengeluaran karena arahnya jelas: uang keluar untuk pembelian. */
  const caraBayar = POLA_CARA_BAYAR.test(bersih);
  const belanja = POLA_BELANJA.test(bersih);
  /* "bayar listrik 200 ribu transfer" juga pembelian: kata transfer di situ
     menyebut cara bayar, bukan perintah memindahkan dana. */
  const kategoriKeluar = POLA_KATEGORI.reduce<string | null>(function (kini, [nama, pola]) {
    return kini ?? (pola.test(bersih) ? nama : null);
  }, null);
  const adaTujuan = /\b(dari|ke|rekening|atm)\b/.test(bersih);
  /* "gaji masuk 2 juta transfer BCA": cara bayarnya disebut sebagai jalur
     uang masuk, jadi bukan perintah memindahkan dana. */
  const transferSumberMasuk =
    POLA_TRANSFER_KATA.test(bersih) && POLA_SUMBER_MASUK.test(bersih) && !adaTujuan;
  const transfer =
    POLA_TRANSFER.test(bersih) &&
    !(caraBayar && belanja) &&
    !(belanja && kategoriKeluar !== null && !adaTujuan) &&
    !transferSumberMasuk;
  const menyebutArah = POLA_MASUK.test(bersih);
  if (transfer) hasil.jenis = 'transfer';
  else if (menyebutArah && !caraBayar) hasil.jenis = 'masuk';
  else hasil.jenis = jenisBawaan;

  /* Akun: untuk transfer, urutan penyebutan menentukan asal lalu tujuan.
     Sumber dana yang jelas dari kalimat diutamakan supaya metode bayar tidak
     tertimpa tebakan dari kata lain. Pada kalimat uang masuk ("gaji masuk 2
     juta transfer BCA"), cara bayar hanya jalur penerimaan, jadi akunnya
     mengikuti sumber yang disebut, bukan dirakit jadi transfer. */
  const sebutan = akunDalam(kata);

  if (transfer) {
    if (/\btarik (tunai|atm)\b/.test(bersih)) {
      hasil.dari = 'Bank';
      hasil.ke = 'Tunai';
    } else {
      const dariIdx = kata.findIndex(function (k) {
        return k === 'dari' || k === 'rekening';
      });
      const keIdx = kata.findIndex(function (k) { return k === 'ke'; });
      const setelah = function (idx: number): NamaAkun | null {
        if (idx < 0) return null;
        for (const s of sebutan) {
          if (s.mulai > idx && s.mulai <= idx + 4) return s.nama;
        }
        return null;
      };
      let dari = setelah(dariIdx) ?? undefined;
      let ke = setelah(keIdx) ?? undefined;
      const dariEksplisit = Boolean(dari);
      /* Akun yang didengar tapi belum terpasang. Yang menyebut "ke" sudah
         pasti tujuan ("transfer 50 ribu ke gopay"), jadi akun itu tidak boleh
         dipakai lagi sebagai sumber dana. */
      const sisa = sebutan.filter(function (s) {
        if (dari && s.nama === dari && s.mulai > dariIdx) return false;
        if (ke && s.nama === ke && s.mulai > keIdx) return false;
        return true;
      });
      if (!dari && sisa.length) dari = sisa[0].nama;
      /* "top up gopay 100 ribu dari bank": akun yang lebih dulu disebut adalah
         dompet yang diisi, jadi tujuan diambil dari sisa sebelum Bank. */
      if (!ke) {
        const calon = sebutan.filter(function (s) { return !dari || s.nama !== dari || s.mulai <= dariIdx; });
        if (calon.length) ke = calon[calon.length - 1].nama;
      }
      if (dari && ke && dari === ke) {
        /* Sumber dana hanya ditebak dari urutan sebutan: yang pasti adalah
           tujuannya, jadi sumber diisi akun lain. */
        if (dariEksplisit) ke = akunBerbeda(dari);
        else dari = akunBerbeda(ke);
      }
      if (!dari && !ke) {
        dari = 'Tunai';
        ke = 'Bank';
      } else if (!dari) {
        dari = akunBerbeda(ke as NamaAkun);
      } else if (!ke) {
        ke = akunBerbeda(dari);
      }
      hasil.dari = dari;
      hasil.ke = ke;
    }
  } else if (sumber.akun) {
    hasil.akun = sumber.akun;
  } else if (sebutan.length) {
    hasil.akun = sebutan[0].nama;
  }

  /* Jumlah: ambil segmen angka terbesar yang masuk akal sebagai nominal.
     Kata yang sudah jadi bagian tanggal ("3 hari lalu", "12 desember")
     dilewati supaya angkanya tidak menempel ke nominal. */
  const segmen: Segmen[] = [];
  for (let i = 0; i < kata.length; i++) {
    if (kataTanggal.has(i)) continue;
    const s = bacaSegmen(kata, i, kataTanggal);
    if (s) {
      segmen.push(s);
      i = s.akhir - 1;
    }
  }
  const nominal = segmen
    .filter(function (s) { return s.nilai >= 1000; })
    .sort(function (a, b) { return b.nilai - a.nilai; })[0];
  if (nominal) hasil.jumlah = Math.round(nominal.nilai);

  /* Kategori: hanya untuk transaksi biasa. Kalimat tanpa kata kategori tetap
     mendapat "Lainnya" supaya ringkasan tidak pernah menampilkan tanda kosong. */
  const daftarKategori = hasil.jenis === 'masuk' ? POLA_KATEGORI_MASUK : POLA_KATEGORI;
  for (const [kategori, pola] of daftarKategori) {
    if (pola.test(bersih)) {
      hasil.kategori = kategori;
      break;
    }
  }
  if (!hasil.kategori && hasil.jenis !== 'transfer') hasil.kategori = 'Lainnya';

  /* Keterangan: susun ulang dari kata asli tanpa angka, kata perintah,
     penyebutan akun, dan frasa cara bayar. Urutannya bebas, misalnya
     "pesen nasi goreng 25.000 bayar pakai gopay" tetap menghasilkan
     "Pesen nasi goreng" tanpa sisa kata cara bayar. */
  if (!transfer) {
    const buang = new Set<number>();
    if (nominal) for (let i = nominal.mulai; i < nominal.akhir; i++) buang.add(i);

    /* Setiap penyebutan akun dibuang bersama kata sambung di depannya
       ("pakai gopay", "lewat bank", "bayar pake tunai", "pakai e wallet"). */
    sebutan.forEach(function (s) {
      for (let i = s.mulai; i < s.akhir; i++) buang.add(i);
      let t = s.mulai - 1;
      while (t >= 0 && /^(pakai|pake|dengan|lewat|via|menggunakan|dari|ke|bayar|dibayar|pindah)$/.test(kata[t])) {
        buang.add(t);
        t--;
      }
    });

    /* "ke gopay" pada transfer ulang harus hilang seluruhnya, sama seperti
       "pakai qris". Tanpa ini keterangan pengeluaran menyisakan kata sambung
       yang menggantung. */
    kata.forEach(function (k, i) {
      if (!/^(dari|ke)$/.test(k)) return;
      const sesudahAkun = sebutan.some(function (s) { return s.mulai === i + 1; });
      const sebelumnyaAkun = sebutan.some(function (s) { return s.akhir === i; });
      if (sesudahAkun || sebelumnyaAkun) buang.add(i);
    });

    /* Kata cara bayar yang berdiri tanpa nama akun ("bayar", "dibayar",
       "harga") hanya menjelaskan pembayaran, bukan isi catatan. Kata
       "transfer" ikut dibuang kalau kalimatnya jelas pembelian ("beli kopi
       bayar pakai transfer"), karena itu nama cara bayar, bukan isi. */
    kata.forEach(function (k, i) {
      if (/^(bayar|dibayar|harga|seharga)$/.test(k)) buang.add(i);
      /* Kalau jenisnya bukan transfer, kata "transfer" di kalimat itu hanya
         nama cara bayar ("bayar listrik 200 ribu transfer"). */
      if (k === 'transfer') buang.add(i);
      /* QRIS bukan akun, jadi tidak pernah masuk daftar sebutan; kata itu
         dibuang di sini supaya keterangan tidak berbunyi "Beli kopi qris". */
      if (POLA_CARA_TANPA_AKUN.test(k.replace(/[^a-z]/g, ''))) buang.add(i);
    });

    /* Sisa angka yang bukan nominal terpilih tidak boleh masuk keterangan
       ("beli kopi 15.000 harga 20.000" tidak menyisakan 15.000). */
    kata.forEach(function (k, i) {
      if (/\d/.test(k)) buang.add(i);
    });

    /* Kata waktu yang sudah menjadi tanggal dibuang seluruhnya, termasuk
       "yang" dan "lalu", supaya keterangan tidak menyisakan kata menggantung. */
    kataTanggal.forEach(function (i) { buang.add(i); });
    kata.forEach(function (k, i) {
      const bersihKata = k.replace(/[.,]+$/g, '');
      if (/^(kemarin|kemaren|kmrn|hari|ini|tadi|barusan|lalu|lagi|kedepan|tanggal)$/.test(bersihKata)
        || BULAN_ID[bersihKata] !== undefined) {
        buang.add(i);
      }
    });

    const sisa = asli.filter(function (k, i) {
      return !buang.has(i) && !KATA_ABAIKAN.test(k.toLowerCase()) && !/\d/.test(k);
    });
    /* Kata kerja penutup seperti "masuk" atau "dapat" hanya menandakan arah
       uang, bukan isi catatan. */
    while (sisa.length > 1 && /^(dapat|dapet|masuk|masukin|diterima|nih|dong|ya)$/i.test(sisa[sisa.length - 1].replace(/[.,]+$/g, ''))) {
      sisa.pop();
    }
    /* "dari bank" hanya menyebut sumber dana, jadi tidak ikut keterangan. */
    if (sisa.length > 2 && /^dari$/i.test(sisa[sisa.length - 2])) sisa.length -= 2;
    /* Kata sambung yang menggantung di ujung juga dibuang. */
    while (sisa.length && /^(dari|ke|lewat)$/i.test(sisa[sisa.length - 1].replace(/[.,]+$/g, ''))) sisa.pop();
    /* Titik penutup dari pengenal suara bukan bagian keterangan. */
    let rapi = sisa.join(' ').replace(/\s+/g, ' ').replace(/^[-\s.,]+|[-\s.,]+$/g, '');
    /* Akun hanya menyimpan kelompok ("E-Wallet"), jadi nama dompet yang
       diucapkan ditambahkan kembali kalau keterangannya belum menyebutnya.
       "beli kopi 15 ribu dana" menjadi "Beli kopi DANA", bukan "Beli kopi". */
    if (sumber.merek && rapi && !rapi.toLowerCase().includes(sumber.merek.toLowerCase())) {
      rapi = rapi + ' ' + sumber.merek;
    }
    if (rapi) hasil.keterangan = rapi.charAt(0).toUpperCase() + rapi.slice(1, 90);
  }

  return hasil;
}

/* Pesan ringkas setelah kalimat terbaca, untuk status di dialog. */
export function ringkasHasil(h: HasilSuara): string {
  const bagian: string[] = [];
  if (h.jenis === 'transfer' && h.dari && h.ke) bagian.push('Transfer ' + h.dari + ' ke ' + h.ke);
  else if (h.jenis) bagian.push(h.jenis === 'masuk' ? 'Pemasukan' : 'Pengeluaran');
  if (h.jumlah) bagian.push('Rp ' + new Intl.NumberFormat('id-ID').format(h.jumlah));
  if (h.keterangan) bagian.push(h.keterangan);
  return bagian.join(' · ');
}

/* Tanggal lokal hari ini, dipakai saat kalimat tidak menyebut waktu. */
export function tanggalHariIni(): string {
  return geserHari(0);
}

/* Tanggal yang aman dipakai untuk menyimpan: hanya YYYY-MM-DD yang benar. */
export function tanggalSah(nilai: string | null | undefined): string {
  if (!nilai || !/^\d{4}-\d{2}-\d{2}$/.test(nilai)) return tanggalHariIni();
  const uji = new Date(nilai + 'T12:00:00');
  if (Number.isNaN(uji.getTime())) return tanggalHariIni();
  return nilai;
}

/* ---------- Balasan singkat ---------- */

/* Balasan AI disusun dari hasil parser: satu kalimat utuh yang menyebut jenis,
   kategori, nominal, dan cara bayar, lalu pertanyaan konfirmasi. Kalimat ini
   selalu jujur pada data yang akan disimpan: kalau nominal atau keterangan
   belum terbaca, balasan menyebutnya, bukan mengarang angka. */
export function balasHasil(h: HasilSuara): string {
  const kurang: string[] = [];
  if (h.jenis === 'transfer') {
    const dari = h.dari ?? 'akun asal';
    const ke = h.ke ?? 'akun tujuan';
    const depan = 'Oke, transfer ' + dari + ' ke ' + ke;
    if (!h.jumlah) {
      kurang.push('nominalnya');
      return depan + '. Nominalnya belum terdengar, ulangi dengan jumlahnya.';
    }
    return depan + ' sebesar Rp ' + rupiah(h.jumlah) + '. Sudah sesuai?';
  }

  const jenisTeks = h.jenis === 'masuk' ? 'pemasukan' : 'pengeluaran';
  let dasar = 'Oke, ' + jenisTeks;
  if (h.kategori && h.kategori !== 'Lainnya') dasar += ' ' + h.kategori;
  if (h.jumlah) dasar += ' Rp ' + rupiah(h.jumlah);
  else kurang.push('nominalnya');
  /* QRIS tanpa sumber dana tidak boleh mendapat akun karangan. */
  if (h.perluKonfirmasi) {
    dasar += '. Sumber dana QRIS-nya belum terdengar.';
    if (h.keterangan) dasar += ' Pengeluaran untuk ' + h.keterangan + '.';
    return dasar + ' Pilih sumber dananya di bawah sebelum disimpan.';
  }
  const metode = h.metode ?? h.akun;
  /* Nama dompet yang sudah ada di keterangan tidak diulang di balasan. */
  const ulang = Boolean(metode && h.keterangan && h.keterangan.toLowerCase().includes(metode.toLowerCase()));
  if (metode && !ulang) dasar += ' via ' + metode;
  if (h.keterangan) dasar += ' untuk ' + h.keterangan;
  dasar += '.';
  if (kurang.length) return dasar + ' Nominalnya belum terdengar, ulangi dengan jumlahnya.';
  return dasar + ' Sudah sesuai?';
}

function rupiah(n: number): string {
  return new Intl.NumberFormat('id-ID').format(n);
}

/* ---------- Pembungkus Web Speech API ---------- */

type HasilUcap = { isFinal: boolean; length: number; [i: number]: { transcript: string } };
type KejadianHasil = Event & { resultIndex: number; results: { length: number; [i: number]: HasilUcap } };
type KejadianGalat = Event & { error: string };

interface Pengenal {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start(): void;
  stop(): void;
  abort(): void;
  onstart: (() => void) | null;
  onresult: ((e: KejadianHasil) => void) | null;
  onerror: ((e: KejadianGalat) => void) | null;
  onend: (() => void) | null;
}

type KonstruktorPengenal = new () => Pengenal;

function ambilKonstruktor(): KonstruktorPengenal | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: KonstruktorPengenal;
    webkitSpeechRecognition?: KonstruktorPengenal;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

export function adaPengenalanSuara(): boolean {
  return ambilKonstruktor() !== null;
}

export function pesanGalatSuara(kode: string): string | null {
  switch (kode) {
    case 'aborted':
      return null;
    case 'not-allowed':
    case 'service-not-allowed':
      return 'Izin mikrofon ditolak. Izinkan akses mikrofon di pengaturan browser, lalu coba lagi.';
    case 'no-speech':
      return 'Belum ada suara tertangkap. Coba lagi dan bicara lebih dekat ke mikrofon.';
    case 'audio-capture':
      return 'Mikrofon tidak ditemukan. Periksa perangkat lalu coba lagi.';
    case 'network':
      return 'Layanan pengenalan suara browser tidak bisa dihubungi dari perangkat ini.';
    case 'language-not-supported':
      return 'Bahasa Indonesia belum didukung browser ini. Ketik transaksinya saja.';
    default:
      return 'Suara belum terbaca. Coba lagi atau ketik transaksinya.';
  }
}

export interface OpsiPendengar {
  onMulai: () => void;
  onHasil: (teks: string, akhir: boolean) => void;
  /* Kode asli dari Web Speech ikut diteruskan supaya pemanggil bisa
     membedakan salah izin, tidak ada suara, dan layanan tak terjangkau. */
  onGalat: (pesan: string | null, kode: string) => void;
  onSelesai: () => void;
  /* Pendengar browser berhenti sendiri setelah beberapa detik hening, bahkan
     saat pengguna masih bersiap bicara. Kalau pengguna belum menekan berhenti,
     pemanggil bisa meminta pendengar menyala lagi. */
  onJeda?: () => boolean;
}

export class PendengarSuara {
  private inst: Pengenal | null = null;
  private berjalan = false;
  private opsi: OpsiPendengar;
  /* Benar saat pengguna sendiri yang menghentikan, supaya pendengar tidak
     menyala lagi setelah browser menutup sesinya. */
  private jeda = false;

  constructor(opsi: OpsiPendengar) {
    this.opsi = opsi;
  }

  aktif(): boolean {
    return this.berjalan || this.inst !== null;
  }

  mulai(): boolean {
    if (this.berjalan || this.inst) return true;
    const Ctor = ambilKonstruktor();
    if (!Ctor) return false;
    const inst = new Ctor();
    inst.lang = 'id-ID';
    inst.continuous = false;
    inst.interimResults = true;
    inst.maxAlternatives = 1;
    inst.onstart = () => {
      this.berjalan = true;
      this.jeda = false;
      this.opsi.onMulai();
    };
    inst.onresult = (e) => {
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const hasil = e.results[i];
        const teks = hasil[0]?.transcript ?? '';
        if (teks) this.opsi.onHasil(teks, hasil.isFinal);
      }
    };
    inst.onerror = (e) => {
      this.berjalan = false;
      this.opsi.onGalat(pesanGalatSuara(e.error), e.error);
    };
    inst.onend = () => {
      this.berjalan = false;
      this.inst = null;
      this.opsi.onSelesai();
      /* Jeda hening bukan akhir: pengguna masih memegang tombol dengar.
         Tanpa sambung ulang, kalimat kedua tidak pernah tertangkap. */
      if (!this.jeda && this.opsi.onJeda?.()) {
        try {
          this.mulai();
        } catch {
          /* Biarkan berhenti kalau browser menolak menyala lagi. */
        }
      }
    };
    this.inst = inst;
    try {
      inst.start();
    } catch {
      this.berjalan = false;
      this.inst = null;
      return false;
    }
    return true;
  }

  hentikan(): void {
    this.jeda = true;
    const inst = this.inst;
    if (!inst) return;
    try {
      inst.stop();
    } catch {
      /* Sudah berhenti sendiri. */
    }
  }

  lepas(): void {
    this.jeda = true;
    const inst = this.inst;
    this.inst = null;
    this.berjalan = false;
    if (!inst) return;
    inst.onstart = null;
    inst.onresult = null;
    inst.onerror = null;
    inst.onend = null;
    try {
      inst.abort();
    } catch {
      /* Sudah berhenti sendiri. */
    }
  }
}
