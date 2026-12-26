/* Sinkronisasi data akun ke Supabase (satu baris JSON per pengguna, RLS by user_id). */

import { ambilSupabase } from "@/lib/supabase";
import {
  STORAGE_KEY,
  BUDGET_KEY,
  KUNCI_TUJUAN,
  KUNCI_ASET,
  KUNCI_UTANG,
  KUNCI_TARGET_LAMA,
} from "./tipe";
import { toast } from "./util";

const KUNCI_PEMILIK = "kelola-uang-pemilik";

export interface PaketData {
  transaksi: unknown[];
  anggaran: Record<string, unknown>;
  tujuan: unknown[];
  aset: unknown[];
  utang: unknown[];
}

let penggunaAktif: string | null = null;
let timerKirim: ReturnType<typeof setTimeout> | undefined;
let sedangKirim = false;
let perluKirimUlang = false;

function bacaJSON(kunci: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(kunci) || "null");
  } catch {
    return null;
  }
}

function daftarLokal(kunci: string): unknown[] {
  const v = bacaJSON(kunci);
  return Array.isArray(v) ? v : [];
}

function objekLokal(kunci: string): Record<string, unknown> {
  const v = bacaJSON(kunci);
  return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
}

export function snapshotLokal(): PaketData {
  return {
    transaksi: daftarLokal(STORAGE_KEY),
    anggaran: objekLokal(BUDGET_KEY),
    tujuan: daftarLokal(KUNCI_TUJUAN),
    aset: daftarLokal(KUNCI_ASET),
    utang: daftarLokal(KUNCI_UTANG),
  };
}

export function tulisSnapshotLokal(snapshot: Partial<PaketData> | null | undefined): void {
  if (!snapshot || typeof snapshot !== "object") return;
  try {
    const transaksi = Array.isArray(snapshot.transaksi) ? snapshot.transaksi : [];
    const anggaran =
      snapshot.anggaran && typeof snapshot.anggaran === "object" && !Array.isArray(snapshot.anggaran)
        ? snapshot.anggaran
        : {};
    const tujuan = Array.isArray(snapshot.tujuan) ? snapshot.tujuan : [];
    const aset = Array.isArray(snapshot.aset) ? snapshot.aset : [];
    const utang = Array.isArray(snapshot.utang) ? snapshot.utang : [];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(transaksi));
    localStorage.setItem(BUDGET_KEY, JSON.stringify(anggaran));
    localStorage.setItem(KUNCI_TUJUAN, JSON.stringify(tujuan));
    localStorage.setItem(KUNCI_ASET, JSON.stringify(aset));
    localStorage.setItem(KUNCI_UTANG, JSON.stringify(utang));
    localStorage.removeItem(KUNCI_TARGET_LAMA);
  } catch {
    /* penyimpanan browser diblokir */
  }
}

export function bersihkanDataLokal(): void {
  try {
    [STORAGE_KEY, BUDGET_KEY, KUNCI_TUJUAN, KUNCI_ASET, KUNCI_UTANG, KUNCI_TARGET_LAMA, KUNCI_PEMILIK].forEach(
      (k) => localStorage.removeItem(k)
    );
    /* sessionStorage tidak dipakai saat ini, tetapi ikut dikosongkan supaya
       aturan "tidak ada sisa data saat keluar" tidak bergantung pada asumsi
       bahwa tidak ada kode yang menulis ke sana kelak. Kunci tema sengaja
       dibiarkan karena itu preferensi tampilan, bukan data pengguna. */
    sessionStorage.clear();
  } catch {
    /* penyimpanan browser diblokir */
  }
}

/* Pembersihan tunggal saat keluar akun: hentikan antrean, hapus salinan di
   perangkat, dan kosongkan data di memori. Dijalankan sebelum signOut supaya
   snapshot terakhir masih punya sesi dan diterima RLS. */
export function bersihkanSesi(): void {
  if (timerKirim) {
    clearTimeout(timerKirim);
    timerKirim = undefined;
  }
  penggunaAktif = null;
  perluKirimUlang = false;
  bersihkanDataLokal();
}

export function pesanError(
  error: { code?: string; message?: string } | null | undefined,
  konteks: "simpan" | "muat" = "simpan"
): string {
  const kode = error?.code || "";
  const pesan = error?.message || "";
  if (/belum dikonfigurasi/i.test(pesan)) {
    return "Akun belum dikonfigurasi. Hubungi pengelola situs.";
  }
  if (kode === "42P01" || /relation .*user_data.* does not exist/i.test(pesan)) {
    return "Tabel data akun belum dibuat. Jalankan SQL di folder supabase/schema.sql.";
  }
  if (kode === "42501" || /row-level security/i.test(pesan)) {
    return "Akses data akun ditolak. Periksa kebijakan RLS di Supabase.";
  }
  return konteks === "muat"
    ? "Gagal memuat data akun. Periksa koneksi lalu coba lagi."
    : "Gagal menyimpan ke akun. Perubahan tetap aman di perangkat ini; coba lagi saat koneksi pulih.";
}

function paketKosong(): PaketData {
  return { transaksi: [], anggaran: {}, tujuan: [], aset: [], utang: [] };
}

/* Data contoh bawaan yang dulu otomatis terisi untuk akun baru. */
const CIRI_CONTOH: Array<Record<string, unknown>> = [
  { jenis: "masuk", jumlah: 4500000, keterangan: "Gaji bulanan", kategori: "Gaji", akun: "Bank" },
  { jenis: "keluar", jumlah: 350000, keterangan: "Belanja mingguan", kategori: "Belanja", akun: "E-Wallet" },
  { jenis: "keluar", jumlah: 60000, keterangan: "Kopi sore", kategori: "Makanan & Minuman", akun: "Tunai" },
  { jenis: "transfer", jumlah: 500000, keterangan: "Isi dompet tunai", kategori: "Transfer", dari: "Bank", ke: "Tunai" },
  { jenis: "keluar", jumlah: 250000, keterangan: "Isi listrik", kategori: "Tagihan & Utilitas", akun: "Bank" },
  { jenis: "masuk", jumlah: 500000, keterangan: "Jualan kue ulang tahun", kategori: "Usaha", akun: "Tunai" },
  { jenis: "keluar", jumlah: 120000, keterangan: "Nonton bareng keluarga", kategori: "Hiburan", akun: "E-Wallet" },
];

function kosongNilai(v: unknown): boolean {
  if (!v) return true;
  if (Array.isArray(v)) return v.length === 0;
  return typeof v === "object" && Object.keys(v as Record<string, unknown>).length === 0;
}

/** True bila paket hanya berisi data contoh bawaan tanpa isian pengguna sama sekali. */
function adalahContohMurni(paket: Partial<PaketData> | null | undefined): boolean {
  if (!paket || typeof paket !== "object") return false;
  const transaksi = Array.isArray(paket.transaksi) ? paket.transaksi : null;
  if (!transaksi || transaksi.length !== CIRI_CONTOH.length) return false;
  if (!kosongNilai(paket.anggaran) || !kosongNilai(paket.tujuan) || !kosongNilai(paket.aset) || !kosongNilai(paket.utang)) {
    return false;
  }
  const sisa = [...CIRI_CONTOH];
  for (const item of transaksi) {
    if (!item || typeof item !== "object") return false;
    const baris = item as Record<string, unknown>;
    const idx = sisa.findIndex((ciri) =>
      ["jenis", "jumlah", "keterangan", "kategori", "akun", "dari", "ke"].every(
        (k) => (baris[k] ?? undefined) === (ciri[k] ?? undefined)
      )
    );
    if (idx === -1) return false;
    sisa.splice(idx, 1);
  }
  return sisa.length === 0;
}

/**
 * Dipanggil sebelum aplikasi dimuat.
 * Mengembalikan true bila data akun sudah ada di cloud (dan sudah ditulis ke localStorage).
 * Akun yang belum pernah diisi (kosong atau hanya berisi contoh bawaan) dianggap mulai dari nol.
 */
export async function siapkanSinkron(userId: string): Promise<boolean> {
  const supabase = await ambilSupabase();
  if (!supabase) throw new Error("Supabase belum dikonfigurasi.");
  const { data, error } = await supabase
    .from("user_data")
    .select("data")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw error;

  if (data && data.data) {
    const paket = data.data as Partial<PaketData>;
    const hanyaContoh = adalahContohMurni(paket);
    tulisSnapshotLokal(hanyaContoh ? paketKosong() : paket);
    try {
      localStorage.setItem(KUNCI_PEMILIK, userId);
    } catch {
      /* abaikan */
    }
    return !hanyaContoh;
  }

  // Tidak ada data cloud. Jangan bawa data lokal milik akun lain ke akun ini.
  try {
    const pemilikLama = localStorage.getItem(KUNCI_PEMILIK);
    if (pemilikLama && pemilikLama !== userId) bersihkanDataLokal();
    localStorage.setItem(KUNCI_PEMILIK, userId);
  } catch {
    /* abaikan */
  }
  // Data lokal yang ternyata hanya contoh bawaan (bukan isian pengguna) dimulai dari nol.
  if (adalahContohMurni(snapshotLokal())) tulisSnapshotLokal(paketKosong());
  return false;
}

export function aktifkanSinkron(userId: string, punyaCloud: boolean): void {
  penggunaAktif = userId;
  try {
    localStorage.setItem(KUNCI_PEMILIK, userId);
  } catch {
    /* abaikan */
  }
  if (!punyaCloud) {
    // Akun baru tanpa data cloud: migrasikan data lokal (bila ada) atau unggah kondisi nol.
    void dorongSekarang(true);
  }
}

export function matikanSinkron(): void {
  if (timerKirim) {
    clearTimeout(timerKirim);
    timerKirim = undefined;
    if (penggunaAktif) void dorongSekarang(false);
  }
  penggunaAktif = null;
  perluKirimUlang = false;
}

export function jadwalkanSinkron(): void {
  if (!penggunaAktif) return;
  if (timerKirim) clearTimeout(timerKirim);
  timerKirim = setTimeout(function () {
    timerKirim = undefined;
    void dorongSekarang(true);
  }, 300);
}

async function dorongSekarang(tampilkanError: boolean): Promise<void> {
  if (!penggunaAktif) return;
  if (sedangKirim) {
    perluKirimUlang = true;
    return;
  }
  sedangKirim = true;
  const userId = penggunaAktif;
  try {
    const supabase = await ambilSupabase();
    if (!supabase || penggunaAktif !== userId) return;
    const { error } = await supabase.from("user_data").upsert(
      {
        user_id: userId,
        data: snapshotLokal(),
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id" }
    );
    if (error) {
      console.error("Sinkron gagal:", error);
      if (tampilkanError) toast(pesanError(error));
    }
  } catch (err) {
    console.error("Sinkron gagal:", err);
    if (tampilkanError) toast("Gagal menyimpan ke akun. Perubahan tetap aman di perangkat ini; coba lagi saat koneksi pulih.");
  } finally {
    sedangKirim = false;
  }
  if (perluKirimUlang && penggunaAktif) {
    perluKirimUlang = false;
    await dorongSekarang(tampilkanError);
  }
}

/**
 * Hentikan antrean sinkron seketika, amankan snapshot terakhir, lalu bersihkan
 * data lokal saat itu juga. Dipakai saat keluar akun: tampilan dan data
 * perangkat dilepas tanpa menunggu jaringan, snapshot tetap dikirim sesudahnya.
 */
export function hentikanDanAmankan(): { userId: string; paket: PaketData } | null {
  if (timerKirim) {
    clearTimeout(timerKirim);
    timerKirim = undefined;
  }
  const userId = penggunaAktif;
  const paket = userId ? snapshotLokal() : null;
  penggunaAktif = null;
  perluKirimUlang = false;
  bersihkanDataLokal();
  return userId && paket ? { userId, paket } : null;
}

/** Kirim snapshot yang sudah diamankan lebih dulu, sekali jalan. */
export async function kirimPaket(userId: string, paket: PaketData): Promise<void> {
  // Tunggu kiriman yang sedang berjalan selesai agar snapshot terbaru menang.
  let tunggu = 0;
  while (sedangKirim && tunggu < 50) {
    await new Promise((resolve) => setTimeout(resolve, 20));
    tunggu++;
  }
  try {
    const supabase = await ambilSupabase();
    if (!supabase) return;
    const { error } = await supabase.from("user_data").upsert(
      {
        user_id: userId,
        data: paket,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id" }
    );
    if (error) console.error("Sinkron gagal:", error);
  } catch (err) {
    console.error("Sinkron gagal:", err);
  }
}

/** Paksa kirim perubahan terakhir, dipakai sebelum keluar akun. */
export async function flushSinkron(): Promise<void> {
  if (timerKirim) {
    clearTimeout(timerKirim);
    timerKirim = undefined;
  }
  if (!penggunaAktif) return;
  // Tunggu kiriman yang sedang berjalan selesai, lalu kirim snapshot terbaru.
  let tunggu = 0;
  while (sedangKirim && tunggu < 50) {
    await new Promise((resolve) => setTimeout(resolve, 20));
    tunggu++;
  }
  perluKirimUlang = false;
  await dorongSekarang(false);
}
