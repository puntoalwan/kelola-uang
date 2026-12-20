/* Util: pencari elemen, format, pembeda angka, aria, toast */

import type { Transaksi } from './tipe';

/* ---------- Elemen ---------- */
/* Cek-null yang rapi: lempar kalau elemen tidak ada (markup salah). */
export function $<T extends HTMLElement = HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error('Elemen tidak ditemukan: ' + id);
  return el as T;
}

export function buat<K extends keyof HTMLElementTagNameMap>(tag: K, kelas?: string | null, teks?: string | null): HTMLElementTagNameMap[K] {
  const n = document.createElement(tag);
  if (kelas) n.className = kelas;
  if (teks !== undefined) n.textContent = teks;
  return n;
}

export function esc(s: string | null | undefined): string {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return c === '&' ? '&amp;' : c === '<' ? '&lt;' : c === '>' ? '&gt;' : c === '"' ? '&quot;' : '&#39;';
  });
}

/* ---------- Motion ---------- */
let reduced = false;
export function setReducedMotion(v: boolean): void { reduced = v; }
export function motionMinimal(): boolean { return reduced; }
export function bacaReducedMotionSekarang(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/* ---------- Format ---------- */
export const fmtRupiah = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 });
export const fmtBulat = new Intl.NumberFormat('id-ID');
export const fmtTanggal = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
export const fmtTanggalHarian = new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' });
export const fmtBulan = new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' });
export const fmtKompak = new Intl.NumberFormat('id-ID', { notation: 'compact', maximumFractionDigits: 1 });

export function kunciBulan(d: Date): string {
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
}

/* ---------- Urutan & angka ---------- */
export function urutTerbaru(a: Transaksi, b: Transaksi): number {
  return b.tanggal.localeCompare(a.tanggal) || (b.id > a.id ? 1 : -1);
}

export function parseJumlah(nilai: string): number {
  const bersih = nilai.replace(/\s/g, '').replace(/\./g, '').replace(',', '.');
  if (!/^\d+(\.\d+)?$/.test(bersih)) return NaN;
  const n = Number(bersih);
  return n > 0 ? Math.round(n) : NaN;
}

export function uid(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

/* ---------- Validasi: sinkron aria-invalid + pesan error ---------- */
function linkError(el: HTMLElement, tampil: boolean): void {
  const errorId = el.dataset.error;
  if (!errorId) return;
  const ids = (el.getAttribute('aria-describedby') || '').split(/\s+/).filter(function (id) {
    return id && id !== errorId;
  });
  if (tampil) ids.push(errorId);
  if (ids.length) el.setAttribute('aria-describedby', ids.join(' '));
  else el.removeAttribute('aria-describedby');
}

export function syncAria(el: HTMLElement): void {
  if (!el.matches || !el.matches('input, select, textarea')) return;
  const isi = el as HTMLInputElement;
  const invalid = el.matches(':user-invalid') || (!isi.validity.valid && isi.value !== '');
  el.setAttribute('aria-invalid', invalid ? 'true' : 'false');
  linkError(el, invalid);
}

/* ---------- Toast ---------- */
let toastTimer: ReturnType<typeof setTimeout> | undefined;
export function toast(pesan: string): void {
  const el = $('toast');
  el.textContent = pesan;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2600);
}

/* Bersihkan timer sisa saat unmount. */
export function bersihkanTimer(): void {
  clearTimeout(toastTimer);
  toastTimer = undefined;
}
