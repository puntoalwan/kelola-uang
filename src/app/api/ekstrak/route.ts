/* Endpoint ekstraksi kalimat suara menjadi isian transaksi.

   Parser yang sama dipakai di perangkat dan di server: teks ucapan masuk
   sebagai JSON, hasilnya keluar dengan bentuk tetap
   { arah, jumlah, kategori, akun, keterangan, tanggal, balasan }.

   Endpoint ini tidak menyimpan apa pun dan tidak memanggil layanan luar.

   Endpoint ini hanya melayani pengguna yang sudah masuk. Tanpa token sesi
   yang sah jawabannya 401, jadi kuota fungsi tidak bisa dipakai orang luar.
   Selain sesi, masih ada pagar batas ukuran isi, pemeriksaan asal permintaan,
   kuota kasar per alamat IP, dan kuota persisten per pengguna di database.
   Tidak ada data pengguna yang ditulis di sini. */

import { parseTransaksi, balasHasil, tanggalSah } from '@/app/aplikasi/logic/suara';
import { KATEGORI_KELUAR, KATEGORI_MASUK } from '@/app/aplikasi/logic/tipe';
import { ambilToken, verifikasiSesi } from '@/lib/verifikasi-sesi';

const BATAS_TEKS = 300;
/* Isi wajar hanya { teks, arah, tanggal }; sekitar 400 byte. Dua kilobyte
   memberi ruang untuk huruf beraksen tanpa membuka pintu kiriman besar. */
const BATAS_ISI = 2048;
const JENDELA_MS = 60_000;
/* Kuota per alamat IP hanya penahan kasar sebelum verifikasi sesi: satu IP
   bisa dipakai banyak pengguna, dan di Vercel tiap instans fungsi punya Map
   sendiri. Yang benar-benar mengikat adalah kuota persisten per pengguna. */
const KUOTA_IP_PER_JENDELA = 60;
/* Batas pemakaian per pengguna, dihitung di database. */
const KUOTA_PENGGUNA = 60;
const JENDELA_DETIK = 60;

type Arah = 'masuk' | 'keluar' | 'transfer';

interface HasilEkstrak {
  arah: Arah;
  jumlah: number | null;
  kategori: string;
  /* Null kalau cara bayarnya QRIS tapi sumber dananya belum disebut; klien
     menampilkan permintaan memilih, bukan menebak Tunai. */
  akun: string | null;
  perluKonfirmasi: boolean;
  metode: string | null;
  keterangan: string;
  tanggal: string;
  balasan: string;
  dari?: string;
  ke?: string;
}

function kategoriSah(nilai: string | undefined, arah: Arah): string {
  if (arah === 'transfer') return 'Transfer';
  const daftar = arah === 'masuk' ? KATEGORI_MASUK : KATEGORI_KELUAR;
  if (nilai && daftar.indexOf(nilai) !== -1) return nilai;
  return nilai || 'Lainnya';
}

/* ---------- Kuota per alamat IP ---------- */

interface Catatan {
  mulai: number;
  jumlah: number;
}

const pemakaian = new Map<string, Catatan>();

function alamatPemanggil(permintaan: Request): string {
  const maju = permintaan.headers.get('x-forwarded-for');
  if (maju) {
    const pertama = maju.split(',')[0].trim();
    if (pertama) return pertama;
  }
  return permintaan.headers.get('x-real-ip')?.trim() || 'tanpa-ip';
}

/* Benar kalau kuota masih ada. Map dibersihkan saat membesar supaya tidak
   tumbuh tanpa batas di proses yang hidup lama. */
function bolehJalan(alamat: string): boolean {
  const kini = Date.now();
  if (pemakaian.size > 5000) {
    pemakaian.forEach(function (catatan, kunci) {
      if (kini - catatan.mulai > JENDELA_MS) pemakaian.delete(kunci);
    });
  }
  const catatan = pemakaian.get(alamat);
  if (!catatan || kini - catatan.mulai > JENDELA_MS) {
    pemakaian.set(alamat, { mulai: kini, jumlah: 1 });
    return true;
  }
  if (catatan.jumlah >= KUOTA_IP_PER_JENDELA) return false;
  catatan.jumlah += 1;
  return true;
}

/* ---------- Pemeriksaan asal ---------- */

/* Hanya halaman aplikasi sendiri yang boleh memakai endpoint ini. Permintaan
   tanpa Origin dan tanpa Referer yang cocok (skrip, curl) ditolak. */
function asalSah(permintaan: Request): boolean {
  const host = permintaan.headers.get('host');
  if (!host) return false;

  const asal = permintaan.headers.get('origin');
  if (asal) {
    try {
      const u = new URL(asal);
      return u.host === host && (u.protocol === 'https:' || u.protocol === 'http:');
    } catch {
      return false;
    }
  }

  const rujuk = permintaan.headers.get('referer');
  if (rujuk) {
    try {
      return new URL(rujuk).host === host;
    } catch {
      return false;
    }
  }

  return false;
}

export async function POST(permintaan: Request): Promise<Response> {
  const token = ambilToken(permintaan);
  const sesi = await verifikasiSesi(token);

  if (!sesi.sah) {
    /* Gangguan layanan dan konfigurasi yang belum lengkap bukan salah pengguna,
       jadi jawabannya 503, bukan 401: menampilkan "silakan masuk" saat
       pengguna sudah masuk hanya menyesatkan. Token yang benar-benar kosong
       atau ditolak tetap 401. */
    if (sesi.alasan === "belum-dikonfigurasi" || sesi.alasan === "layanan-gagal") {
      return Response.json(
        { galat: "Layanan sesi sedang tidak tersedia. Coba lagi nanti." },
        { status: 503, headers: { "cache-control": "no-store" } }
      );
    }
    return Response.json(
      { galat: "Masuk ke akunmu untuk memakai fitur suara." },
      { status: 401, headers: { "cache-control": "no-store" } }
    );
  }

  if (!asalSah(permintaan)) {
    return Response.json(
      { galat: "Permintaan hanya diterima dari aplikasi Kelola Uang." },
      { status: 403, headers: { "cache-control": "no-store" } }
    );
  }

  if (!bolehJalan(alamatPemanggil(permintaan))) {
    return Response.json(
      { galat: "Terlalu banyak permintaan. Tunggu sebentar lalu coba lagi." },
      { status: 429, headers: { "cache-control": "no-store", "retry-after": "60" } }
    );
  }

  /* Kuota persisten per pengguna, dihitung di database. Fungsi yang belum
     dipasang (kode PGRST202) adalah keadaan sementara saat migrasi, bukan
     alasan mematikan fitur; pada keadaan itu kuota per alamat IP di atas tetap
     berlaku. Galat lain, misalnya database tidak terjangkau, tetap ditolak
     karena pagar yang gagal tidak boleh berubah menjadi pintu terbuka. */
  let bolehPakai: boolean;
  try {
    const { data, error } = await sesi.akses.rpc("naikkan_ekstrak", {
      batas: KUOTA_PENGGUNA,
      jendela_detik: JENDELA_DETIK,
    });
    if (error) {
      if (error.code === "PGRST202") bolehPakai = true;
      else throw error;
    } else {
      bolehPakai = data === true;
    }
  } catch {
    return Response.json(
      { galat: "Layanan sesaat tidak tersedia. Coba lagi nanti." },
      { status: 503, headers: { "cache-control": "no-store" } }
    );
  }

  if (!bolehPakai) {
    return Response.json(
      { galat: "Kuota fitur suara habis. Tunggu sebentar lalu coba lagi." },
      { status: 429, headers: { "cache-control": "no-store", "retry-after": "60" } }
    );
  }

  const panjang = Number(permintaan.headers.get('content-length') || 0);
  if (panjang > BATAS_ISI) {
    return Response.json(
      { galat: 'Isi permintaan terlalu besar.' },
      { status: 413, headers: { 'cache-control': 'no-store' } }
    );
  }

  let teksMentah: string;
  try {
    teksMentah = await permintaan.text();
  } catch {
    return Response.json(
      { galat: 'Isi permintaan tidak terbaca.' },
      { status: 400, headers: { 'cache-control': 'no-store' } }
    );
  }

  if (teksMentah.length > BATAS_ISI) {
    return Response.json(
      { galat: 'Isi permintaan terlalu besar.' },
      { status: 413, headers: { 'cache-control': 'no-store' } }
    );
  }

  let isi: { teks?: unknown; tanggal?: unknown; arah?: unknown };
  try {
    isi = JSON.parse(teksMentah);
  } catch {
    return Response.json(
      { galat: 'Isi permintaan harus JSON.' },
      { status: 400, headers: { 'cache-control': 'no-store' } }
    );
  }
  if (!isi || typeof isi !== 'object') {
    return Response.json(
      { galat: 'Isi permintaan harus JSON.' },
      { status: 400, headers: { 'cache-control': 'no-store' } }
    );
  }

  const teks = typeof isi.teks === 'string' ? isi.teks.trim().slice(0, BATAS_TEKS) : '';
  if (!teks) {
    return Response.json(
      { galat: 'Teks ucapan kosong.' },
      { status: 400, headers: { 'cache-control': 'no-store' } }
    );
  }

  const arahDiminta: Arah =
    isi.arah === 'masuk' || isi.arah === 'transfer' ? (isi.arah as Arah) : 'keluar';
  const h = parseTransaksi(teks, arahDiminta === 'transfer' ? 'keluar' : arahDiminta);
  const arah: Arah = h.jenis ?? arahDiminta;

  /* Urutan tanggal: yang dikirim klien, lalu yang disebut kalimat, lalu hari
     ini. Semua lewat tanggalSah supaya bentuknya selalu YYYY-MM-DD yang benar. */
  const tanggal = tanggalSah(typeof isi.tanggal === 'string' ? isi.tanggal : h.tanggal);

  const hasil: HasilEkstrak = {
    arah,
    jumlah: h.jumlah ?? null,
    kategori: kategoriSah(h.kategori, arah),
    akun: arah === 'transfer' ? h.dari ?? 'Tunai' : h.akun ?? null,
    perluKonfirmasi: Boolean(h.perluKonfirmasi),
    metode: h.metode ?? null,
    keterangan: h.keterangan ?? '',
    tanggal,
    balasan: balasHasil(h),
  };
  if (arah === 'transfer') {
    hasil.dari = h.dari ?? 'Tunai';
    hasil.ke = h.ke ?? 'Bank';
  }

  return Response.json(hasil, {
    headers: { 'cache-control': 'no-store' },
  });
}
