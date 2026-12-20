/* Sinkronisasi data akun ke Supabase (satu baris JSON per pengguna, RLS by user_id). */

import { supabase } from "@/lib/supabase";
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
  } catch {
    /* penyimpanan browser diblokir */
  }
}

function pesanError(error: { code?: string; message?: string } | null | undefined): string {
  const kode = error?.code || "";
  const pesan = error?.message || "";
  if (kode === "42P01" || /relation .*user_data.* does not exist/i.test(pesan)) {
    return "Tabel data akun belum dibuat. Jalankan SQL di folder supabase/schema.sql.";
  }
  if (kode === "42501" || /row-level security/i.test(pesan)) {
    return "Akses data akun ditolak. Periksa kebijakan RLS di Supabase.";
  }
  return "Gagal menyimpan ke akun. Periksa koneksi lalu coba lagi.";
}

/**
 * Dipanggil sebelum aplikasi dimuat.
 * Mengembalikan true bila data akun sudah ada di cloud (dan sudah ditulis ke localStorage).
 */
export async function siapkanSinkron(userId: string): Promise<boolean> {
  if (!supabase) throw new Error("Supabase belum dikonfigurasi.");
  const { data, error } = await supabase
    .from("user_data")
    .select("data")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw error;

  if (data && data.data) {
    tulisSnapshotLokal(data.data as Partial<PaketData>);
    try {
      localStorage.setItem(KUNCI_PEMILIK, userId);
    } catch {
      /* abaikan */
    }
    return true;
  }

  // Tidak ada data cloud. Jangan bawa data lokal milik akun lain ke akun ini.
  try {
    const pemilikLama = localStorage.getItem(KUNCI_PEMILIK);
    if (pemilikLama && pemilikLama !== userId) bersihkanDataLokal();
    localStorage.setItem(KUNCI_PEMILIK, userId);
  } catch {
    /* abaikan */
  }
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
    // Migrasi otomatis data lokal (atau data awal) ke akun baru.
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
  if (!penggunaAktif || !supabase) return;
  if (sedangKirim) {
    perluKirimUlang = true;
    return;
  }
  sedangKirim = true;
  const userId = penggunaAktif;
  try {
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
    if (tampilkanError) toast("Gagal menyimpan ke akun. Periksa koneksi lalu coba lagi.");
  } finally {
    sedangKirim = false;
  }
  if (perluKirimUlang && penggunaAktif) {
    perluKirimUlang = false;
    await dorongSekarang(tampilkanError);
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
