/* State: data transaksi, anggaran, tujuan, aset, utang + penyimpanan lokal */

import { STORAGE_KEY, BUDGET_KEY, KUNCI_TUJUAN, KUNCI_ASET, KUNCI_UTANG, KUNCI_TARGET_LAMA, type Transaksi, type Anggaran, type Tujuan, type Aset, type Utang } from './tipe';
import { uid, toast } from './util';
import { jadwalkanSinkron } from './sinkron';

/* ---------- Data yang bisa berubah ---------- */
export const data = {
  transaksi: [] as Transaksi[],
  anggaran: {} as Anggaran,
  daftarTujuan: [] as Tujuan[],
  daftarAset: [] as Aset[],
  daftarUtang: [] as Utang[],
  editId: null as string | null,
  hapusIds: [] as string[],
  dipilih: [] as string[],
  barisBaruId: null as string | null,
  barisTampil: 25,
  ubahTujuanId: null as string | null,
  setorTujuanId: null as string | null,
  ubahAsetId: null as string | null,
  ubahUtangId: null as string | null,
};

export const BATAS_BARIS = 25;

/* ---------- Transaksi ---------- */
export function isiContoh(): void {
  const hari = function (mundur: number) {
    const d = new Date(); d.setDate(d.getDate() - mundur);
    return d.toISOString().slice(0, 10);
  };
  data.transaksi = [
    { id: uid(), tanggal: hari(0),  jenis: 'masuk',    jumlah: 4500000, keterangan: 'Gaji bulanan',           kategori: 'Gaji',   akun: 'Bank' },
    { id: uid(), tanggal: hari(1),  jenis: 'keluar',   jumlah: 350000,  keterangan: 'Belanja mingguan',       kategori: 'Belanja', akun: 'E-Wallet' },
    { id: uid(), tanggal: hari(2),  jenis: 'keluar',   jumlah: 60000,   keterangan: 'Kopi sore',              kategori: 'Makanan & Minuman', akun: 'Tunai' },
    { id: uid(), tanggal: hari(3),  jenis: 'transfer', jumlah: 500000,  keterangan: 'Isi dompet tunai',       kategori: 'Transfer', dari: 'Bank', ke: 'Tunai' },
    { id: uid(), tanggal: hari(4),  jenis: 'keluar',   jumlah: 250000,  keterangan: 'Isi listrik',            kategori: 'Tagihan & Utilitas', akun: 'Bank' },
    { id: uid(), tanggal: hari(6),  jenis: 'masuk',    jumlah: 500000,  keterangan: 'Jualan kue ulang tahun', kategori: 'Usaha',  akun: 'Tunai' },
    { id: uid(), tanggal: hari(9),  jenis: 'keluar',   jumlah: 120000,  keterangan: 'Nonton bareng keluarga', kategori: 'Hiburan', akun: 'E-Wallet' }
  ];
  simpanTransaksi();
}

export function load(): void {
  /* Akun baru/kosong mulai dari nol; contoh data hanya lewat tombol "Muat contoh data". */
  data.transaksi = [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const list = JSON.parse(raw);
      if (Array.isArray(list)) data.transaksi = list;
    }
  } catch { /* storage tidak tersedia */ }
  /* Normalkan data lama: akun wajib ada, transfer wajib punya asal-tujuan. */
  data.transaksi.forEach(function (t: Transaksi) {
    if (t.jenis === 'transfer') {
      if (!t.dari) t.dari = 'Tunai';
      if (!t.ke) t.ke = 'Bank';
    } else if (!t.akun) {
      t.akun = 'Tunai';
    }
  });
}

export function simpanTransaksi(): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data.transaksi));
    jadwalkanSinkron();
    return true;
  } catch {
    toast('Gagal menyimpan: penyimpanan browser penuh atau diblokir');
    return false;
  }
}

/* ---------- Daftar tujuan/aset/utang ---------- */
export function bacaDaftar<T>(kunci: string): T[] {
  try { const v = JSON.parse(localStorage.getItem(kunci) || 'null'); return Array.isArray(v) ? v : []; }
  catch { return []; }
}

export function tulisDaftar(kunci: string, isi: unknown): boolean {
  try {
    localStorage.setItem(kunci, JSON.stringify(isi));
    jadwalkanSinkron();
    return true;
  } catch {
    toast('Gagal menyimpan: penyimpanan browser penuh atau diblokir');
    return false;
  }
}

/* ---------- Anggaran ---------- */
export function loadAnggaran(): void {
  try { data.anggaran = JSON.parse(localStorage.getItem(BUDGET_KEY) || 'null') || {}; }
  catch { data.anggaran = {}; }
}

export function simpanAnggaran(anggaran: Anggaran): boolean {
  try {
    localStorage.setItem(BUDGET_KEY, JSON.stringify(anggaran));
    jadwalkanSinkron();
    return true;
  } catch {
    toast('Gagal menyimpan anggaran: penyimpanan browser diblokir');
    return false;
  }
}

/* ---------- Hitungan dari daftar ---------- */
export function totalAset(): number {
  return data.daftarAset.reduce(function (a, x) { return a + (Number(x.nilai) || 0); }, 0);
}
export function totalUtang(): number {
  return data.daftarUtang.reduce(function (a, x) { return a + (Number(x.sisa) || 0); }, 0);
}
export function cicilanPerBulan(): number {
  return data.daftarUtang.reduce(function (a, x) { return a + (Number(x.cicilan) || 0); }, 0);
}
export function kasTabungan(): number {
  return data.daftarAset.reduce(function (a, x) {
    return x.jenis === 'Kas & tabungan' ? a + (Number(x.nilai) || 0) : a;
  }, 0);
}
export function jumlahBulan(kunci: string, jenis: 'masuk' | 'keluar'): number {
  return data.transaksi.reduce(function (a, t) {
    return t.tanggal.slice(0, 7) === kunci && t.jenis === jenis ? a + t.jumlah : a;
  }, 0);
}
export function rataKeluar(bulan: number): number {
  const kini = new Date(); let total = 0;
  for (let i = 0; i < bulan; i++) {
    const d = new Date(kini.getFullYear(), kini.getMonth() - i, 1);
    const y = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
    total += jumlahBulan(y, 'keluar');
  }
  return total / bulan;
}
export function sisaBulan(iso: string): number {
  if (!iso) return 0;
  const d = new Date(iso + 'T00:00:00');
  if (isNaN(d.getTime())) return 0;
  const kini = new Date();
  const beda = (d.getFullYear() - kini.getFullYear()) * 12 + (d.getMonth() - kini.getMonth());
  return Math.max(0, beda);
}

/* Muat seluruh data dari localStorage + migrasi target lama ke tujuan. */
export function muatSemua(): void {
  load();
  loadAnggaran();
  data.daftarTujuan = bacaDaftar<Tujuan>(KUNCI_TUJUAN);
  data.daftarAset = bacaDaftar<Aset>(KUNCI_ASET);
  data.daftarUtang = bacaDaftar<Utang>(KUNCI_UTANG);
  data.editId = null;
  data.hapusIds = [];
  data.dipilih = [];
  data.barisBaruId = null;
  data.barisTampil = BATAS_BARIS;
  data.ubahTujuanId = null;
  data.setorTujuanId = null;
  data.ubahAsetId = null;
  data.ubahUtangId = null;

  if (!data.daftarTujuan.length) {
    let targetLama = 0;
    try { targetLama = Number(localStorage.getItem(KUNCI_TARGET_LAMA)) || 0; } catch { targetLama = 0; }
    if (targetLama > 0) {
      data.daftarTujuan = [{ id: uid(), nama: 'Target tabungan', target: targetLama, terkumpul: 0, tenggat: '' }];
      tulisDaftar(KUNCI_TUJUAN, data.daftarTujuan);
    }
  }
}

/* Kosongkan seluruh data di memori tanpa menyentuh penyimpanan. Dipakai saat
   keluar akun: setelah tab dilepas, tidak boleh ada sisa transaksi, anggaran,
   tujuan, aset, atau utang milik pengguna sebelumnya yang masih terbaca. */
export function kosongkanData(): void {
  data.transaksi = [];
  data.anggaran = {};
  data.daftarTujuan = [];
  data.daftarAset = [];
  data.daftarUtang = [];
  data.editId = null;
  data.hapusIds = [];
  data.dipilih = [];
  data.barisBaruId = null;
  data.barisTampil = BATAS_BARIS;
  data.ubahTujuanId = null;
  data.setorTujuanId = null;
  data.ubahAsetId = null;
  data.ubahUtangId = null;
}
