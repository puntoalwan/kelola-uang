/* Endpoint ekstraksi kalimat suara menjadi isian transaksi.

   Parser yang sama dipakai di perangkat dan di server: teks ucapan masuk
   sebagai JSON, hasilnya keluar dengan bentuk tetap
   { arah, jumlah, kategori, akun, keterangan, tanggal, balasan }.

   Endpoint ini tidak menyimpan apa pun dan tidak memanggil layanan luar. */

import { parseTransaksi, balasHasil, tanggalSah } from '@/app/aplikasi/logic/suara';
import { KATEGORI_KELUAR, KATEGORI_MASUK } from '@/app/aplikasi/logic/tipe';

const BATAS_TEKS = 300;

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

export async function POST(permintaan: Request): Promise<Response> {
  let isi: { teks?: unknown; tanggal?: unknown; arah?: unknown };
  try {
    isi = await permintaan.json();
  } catch {
    return Response.json({ galat: 'Isi permintaan harus JSON.' }, { status: 400 });
  }

  const teks = typeof isi.teks === 'string' ? isi.teks.trim().slice(0, BATAS_TEKS) : '';
  if (!teks) {
    return Response.json({ galat: 'Teks ucapan kosong.' }, { status: 400 });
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
