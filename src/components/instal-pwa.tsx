'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { toast } from '@/app/aplikasi/logic/util';
import { apkUrl, version, fileSize, updatedAt } from '@/config/app-release';
import './instal-pwa.css';

/* Peristiwa beforeinstallprompt belum ada di tipe DOM standar, jadi bentuknya
   dideklarasikan sendiri: simpan objeknya, panggil prompt() saat tombol diklik. */
interface PromptInstal extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

/* Safari iOS dan iPadOS tidak punya beforeinstallprompt, jadi pengguna diarahkan
   lewat menu Bagikan. Peramban lain yang belum mengirim peristiwa itu diberi
   panduan manual di dialog, bukan toast singkat yang cepat hilang. */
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

/* Tautan Pasang Aplikasi di footer. Perilaku diatur oleh src/config/app-release.ts:
   - apkUrl terisi  : tautan mengunduh APK Android langsung dari GitHub Releases.
                      Elemen berubah dari <button> menjadi <a download>, dengan
                      kelas dan tampilan yang sama seperti tautan footer lain.
                      Untuk tautan lintas domain sebagian browser mengabaikan
                      atribut download, tetapi GitHub mengirim berkas rilis
                      dengan header attachment, jadi unduhan tetap terjadi.
   - apkUrl kosong  : perilaku lama dipertahankan sebagai jalan sementara
                      (prompt PWA bila tersedia, kalau tidak, dialog panduan
                      manual) sampai berkas APK dipublikasikan. */
export default function InstalPwa() {
  const nilai = useSyncExternalStore(langganan, potret, () => 0);
  const tampil = (nilai & BIT_TERPASANG) === 0 && (nilai & BIT_SUDAH) === 0;
  const [panduanBuka, setPanduanBuka] = useState(false);
  const dialogRef = useRef<HTMLDialogElement | null>(null);

  /* <dialog> bawaan menangani Esc, kunci fokus, dan penutupan lewat backdrop. */
  useEffect(function () {
    const d = dialogRef.current;
    if (!d) return;
    if (panduanBuka && !d.open) d.showModal();
    else if (!panduanBuka && d.open) d.close();
  }, [panduanBuka]);

  const pasang = useCallback(async function () {
    const p = promptTertunda;
    if (!p) {
      setPanduanBuka(true);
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

  /* APK sudah diisi di config: footer menjadi tautan unduhan. Selain https
     tidak diterima supaya config keliru tidak berubah menjadi href aneh.
     Posisi, ikon, label, dan gaya teks sama persis seperti versi tombol. */
  const urlApk = /^https:\/\//.test(apkUrl) ? apkUrl : "";
  if (urlApk) {
    const keterangan = [
      version ? "versi " + version : "",
      fileSize,
      updatedAt ? "diperbarui " + updatedAt : "",
    ]
      .filter(Boolean)
      .join(", ");
    const label = "Unduh aplikasi Android " + (keterangan ? "(" + keterangan + ")" : "");
    return (
      <a
        href={urlApk}
        download=""
        className="tautan-footer instal-pwa"
        title={label}
        aria-label={label}
      >
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
          <path d="M10 3v9" />
          <path d="m6.5 8.5 3.5 3.5 3.5-3.5" />
          <path d="M4 15.5h12" />
        </svg>
        Pasang Aplikasi
      </a>
    );
  }

  return (
    <>
      <button
        type="button"
        className="tautan-footer instal-pwa"
        onClick={pasang}
        aria-haspopup={(nilai & BIT_PROMPT) !== 0 ? undefined : 'dialog'}
      >
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
          <path d="M10 3v9" />
          <path d="m6.5 8.5 3.5 3.5 3.5-3.5" />
          <path d="M4 15.5h12" />
        </svg>
        Pasang Aplikasi
      </button>

      <dialog
        id="dialog-panduan-instal"
        className="panduan-instal"
        ref={dialogRef}
        aria-labelledby="judul-panduan-instal"
        onClose={() => setPanduanBuka(false)}
        onClick={(e) => {
          if (e.target === e.currentTarget) setPanduanBuka(false);
        }}
      >
        <h2 id="judul-panduan-instal">Pasang Kelola Uang</h2>
        <p className="muted">
          Tambahkan ke layar utama agar terbuka layar penuh seperti aplikasi, tanpa perlu unduh file APK.
        </p>

        <div className="panduan-isi">
          <section className="panduan-asal">
            <h3>Android (Chrome)</h3>
            <ol className="panduan-langkah">
              <li>Ketuk ikon titik tiga (⋮) di pojok kanan atas browser.</li>
              <li>Pilih &ldquo;Instal aplikasi&rdquo; atau &ldquo;Tambahkan ke layar utama&rdquo;.</li>
              <li>Ketuk &ldquo;Instal&rdquo;.</li>
            </ol>
          </section>

          <section className="panduan-asal">
            <h3>iPhone / iPad (Safari)</h3>
            <ol className="panduan-langkah">
              <li>Ketuk ikon Bagikan (kotak dengan panah ke atas).</li>
              <li>Pilih &ldquo;Tambah ke Layar Utama&rdquo;.</li>
              <li>Ketuk &ldquo;Tambah&rdquo;.</li>
            </ol>
          </section>
        </div>

        <p className="panduan-catatan">
          Aman: ini bukan file APK, melainkan pintasan resmi dari browser yang terisolasi di perangkatmu.
        </p>

        <div className="dialog-actions">
          <button type="button" className="btn-stamp" onClick={() => setPanduanBuka(false)}>
            Tutup
          </button>
        </div>
      </dialog>
    </>
  );
}
