'use client';

import { useCallback, useSyncExternalStore } from 'react';
import { toast } from '@/app/aplikasi/logic/util';
import './instal-pwa.css';

/* Peristiwa beforeinstallprompt belum ada di tipe DOM standar, jadi bentuknya
   dideklarasikan sendiri: simpan objeknya, panggil prompt() saat tombol diklik. */
interface PromptInstal extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

/* Safari iOS dan iPadOS tidak punya beforeinstallprompt, jadi pengguna diarahkan
   lewat menu Bagikan. Peramban lain yang belum mengirim peristiwa itu diarahkan
   ke menu pasang bawaan peramban. */
const PETUNJUK_IOS = "Ketuk ikon Bagikan lalu pilih 'Tambah ke Layar Utama'.";
const PETUNJUK_UMUM = "Buka menu peramban, lalu pilih 'Pasang aplikasi'.";

function diIos(): boolean {
  const ua = navigator.userAgent;
  if (/iPad|iPhone|iPod/.test(ua)) return true;
  // iPadOS 13 ke atas melapor sebagai Mac; sentuhan membedakannya.
  return navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
}

function modeStandalone(): boolean {
  if (window.matchMedia('(display-mode: standalone)').matches) return true;
  const ios = window.navigator as Navigator & { standalone?: boolean };
  return ios.standalone === true;
}

/* Tampilkan pesan lewat toast yang sudah ada di halaman aplikasi. Bila elemen
   toast tidak tersedia, klik tetap berjalan tanpa galat. */
function kabari(pesan: string) {
  try {
    toast(pesan);
  } catch {
    /* Halaman tanpa elemen toast: tidak ada yang perlu dilakukan. */
  }
}

/* ---------- Keadaan instalasi di luar React ---------- */
/* Satu peristiwa ditahan per halaman dan dibaca lewat useSyncExternalStore,
   supaya tidak ada setState di dalam effect dan tidak ada pembacaan localStorage. */
const BIT_TERPASANG = 1;
const BIT_PROMPT = 2;
const BIT_SUDAH = 4;

let promptTertunda: PromptInstal | null = null;
let sudahDipasang = false;
let pendengarSistem: (() => void)[] = [];
let pendengarSiap = false;

function potret(): number {
  if (typeof window === 'undefined') return 0;
  return (modeStandalone() ? BIT_TERPASANG : 0) | (promptTertunda ? BIT_PROMPT : 0) | (sudahDipasang ? BIT_SUDAH : 0);
}

function umumkan() {
  for (const f of pendengarSistem) f();
}

function pasangPendengar() {
  if (typeof window === 'undefined' || pendengarSiap) return;
  pendengarSiap = true;

  window.addEventListener('beforeinstallprompt', function (e) {
    // Tahan banner bawaan peramban; tombol footer yang memicu prompt.
    e.preventDefault();
    promptTertunda = e as PromptInstal;
    umumkan();
  });

  window.addEventListener('appinstalled', function () {
    promptTertunda = null;
    sudahDipasang = true;
    umumkan();
  });

  // Mode tampilan bisa berubah tanpa memuat ulang, misalnya saat tab
  // dipindah ke jendela aplikasi yang sudah terpasang.
  const mode = window.matchMedia('(display-mode: standalone)');
  if (typeof mode.addEventListener === 'function') {
    mode.addEventListener('change', umumkan);
  }
}

function langganan(f: () => void) {
  pendengarSistem = [...pendengarSistem, f];
  pasangPendengar();
  return function () {
    pendengarSistem = pendengarSistem.filter((x) => x !== f);
  };
}

/* Hook React memasang langganan setelah mount, jadi penyiapan awal juga
   dijalankan sekali di sini agar peristiwa yang datang sebelum hidrasi tidak
   hilang. Di server fungsi ini tidak melakukan apa pun. */
pasangPendengar();

/* Tombol Pasang Aplikasi bergaya tautan footer. Selalu tersedia selama aplikasi
   belum berjalan dalam mode standalone, termasuk saat peramban belum mengirim
   beforeinstallprompt; pada keadaan itu klik menampilkan petunjuk manual. */
export default function InstalPwa() {
  const nilai = useSyncExternalStore(langganan, potret, () => 0);
  const tampil = (nilai & BIT_TERPASANG) === 0 && (nilai & BIT_SUDAH) === 0;

  const pasang = useCallback(async function () {
    const p = promptTertunda;
    if (!p) {
      kabari(diIos() ? PETUNJUK_IOS : PETUNJUK_UMUM);
      return;
    }
    // Prompt hanya boleh dipakai sekali, jadi lepaskan sebelum dipanggil.
    promptTertunda = null;
    umumkan();
    try {
      await p.prompt();
      const { outcome } = await p.userChoice;
      if (outcome === 'dismissed') {
        // Dibatalkan: tombol kembali dan klik berikutnya memberi petunjuk.
        umumkan();
      } else {
        // Diterima: tombol disembunyikan menunggu appinstalled.
        sudahDipasang = true;
        umumkan();
      }
    } catch {
      kabari(diIos() ? PETUNJUK_IOS : PETUNJUK_UMUM);
      umumkan();
    }
  }, []);

  if (!tampil) return null;

  return (
    <button type="button" className="tautan-footer instal-pwa" onClick={pasang}>
      <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
        <path d="M10 3v9" />
        <path d="m6.5 8.5 3.5 3.5 3.5-3.5" />
        <path d="M4 15.5h12" />
      </svg>
      Pasang Aplikasi
    </button>
  );
}
