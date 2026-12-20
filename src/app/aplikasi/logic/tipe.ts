/* Tipe data dan konstanta aplikasi */

export interface Transaksi {
  id: string;
  tanggal: string; // YYYY-MM-DD
  jenis: 'masuk' | 'keluar' | 'transfer';
  jumlah: number;
  keterangan: string;
  kategori: string;
  akun?: string;  // sumber dana untuk masuk/keluar
  dari?: string;  // transfer: akun asal
  ke?: string;    // transfer: akun tujuan
}

export interface Anggaran {
  [kategori: string]: number;
}

export interface Tujuan {
  id: string;
  nama: string;
  target: number;
  terkumpul: number;
  tenggat: string;
}

export interface Aset {
  id: string;
  nama: string;
  jenis: string;
  nilai: number;
}

export interface Utang {
  id: string;
  nama: string;
  sisa: number;
  cicilan: number;
}

export interface BagianKesehatan {
  nama: string;
  nilai: number;
  maks: number;
  ket: string;
}

export const STORAGE_KEY = 'kelola-uang-transaksi-v1';
export const BUDGET_KEY = 'kelola-uang-anggaran-v1';
export const KUNCI_TUJUAN = 'kelola-uang-tujuan-v1';
export const KUNCI_ASET = 'kelola-uang-aset-v1';
export const KUNCI_UTANG = 'kelola-uang-utang-v1';
export const KUNCI_TARGET_LAMA = 'kelola-uang-target-v1';

export const KATEGORI_KELUAR = ['Makanan & Minuman', 'Belanja', 'Transportasi', 'Tagihan & Utilitas', 'Hiburan', 'Kesehatan', 'Pendidikan', 'Lainnya'];
export const KATEGORI_MASUK = ['Gaji', 'Bonus', 'Usaha', 'Hadiah', 'Lainnya'];
export const DAFTAR_AKUN = ['Tunai', 'Bank', 'E-Wallet'] as const;
export type NamaAkun = (typeof DAFTAR_AKUN)[number];

export const LIHAT = ['ringkasan', 'transaksi', 'anggaran', 'tujuan', 'kekayaan'] as const;
export type NamaLihat = (typeof LIHAT)[number];
