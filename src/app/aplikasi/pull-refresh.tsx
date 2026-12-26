/* From Uiverse.io by AbanoubMagdy1 - https://uiverse.io/AbanoubMagdy1/evil-bullfrog-30
   MIT License, Copyright (c) AbanoubMagdy1 (Abanoub Magdy) */
'use client';

import { useEffect, useRef } from 'react';
import { flushSinkron, pesanError, siapkanSinkron } from './logic/sinkron';
import { muatSemua } from './logic/state';
import { render } from './logic/render';
import { toast } from './logic/util';
import './pull-refresh.css';

/* Ambang tarik dalam piksel setelah resistensi. Di atas angka ini, lepas layar
   memicu pembaruan; di bawahnya indikator kembali naik tanpa efek. */
const AMBANG = 72;
/* Tarikan jari diperlambat agar terasa berbobot dan tidak menutupi isi. */
const RESISTENSI = 0.55;
/* Batas atas jarak turun indikator, sekaligus posisi saat sedang memuat. */
const BATAS = 120;

/* Tarik untuk memperbarui, khusus layar sentuh. Tarikan hanya dimulai saat
   halaman berada di posisi paling atas, tidak saat ada dialog terbuka, dan
   tidak saat jari mulai di dalam kolom isian. */
export default function PullRefresh({ userId }: { userId: string }) {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(
    function () {
      const el = ref.current;
      if (!el) return;
      const teks = el.querySelector<HTMLElement>('.ku-tarik-teks');
      const kepala = document.querySelector<HTMLElement>('header.site');

      let mulaiY = 0;
      let mulaiX = 0;
      let aktif = false;
      let sibuk = false;
      let tarik = 0;

      function ukurKepala() {
        const tinggi = kepala ? kepala.offsetHeight : 56;
        el!.style.setProperty('--ku-atas', `${Math.round(tinggi)}px`);
      }

      function gambar(nilai: number, halus: boolean) {
        tarik = nilai;
        el!.style.setProperty('--ku-tarik', `${nilai.toFixed(1)}px`);
        el!.style.setProperty('--ku-opasitas', nilai > 0 ? String(Math.min(1, nilai / 44)) : '0');
        el!.style.setProperty('--ku-putar', `${Math.round(Math.min(1, nilai / AMBANG) * 180)}deg`);
        el!.dataset.siap = nilai >= AMBANG ? 'true' : 'false';
        el!.dataset.halus = halus ? 'true' : 'false';
        if (nilai <= 0) delete el!.dataset.halus;
      }

      function pulihkan() {
        el!.dataset.state = 'diam';
        if (teks) teks.textContent = 'Tarik untuk memperbarui';
        gambar(0, true);
      }

      async function segarkan() {
        sibuk = true;
        el!.dataset.state = 'memuat';
        el!.dataset.halus = 'true';
        if (teks) teks.textContent = 'Memperbarui…';
        gambar(AMBANG, false);
        try {
          await flushSinkron();
          await siapkanSinkron(userId);
          muatSemua();
          render();
          toast('Data diperbarui.');
        } catch (err) {
          toast(pesanError(err as { code?: string; message?: string }, 'muat'));
        } finally {
          sibuk = false;
          pulihkan();
        }
      }

      function onStart(e: TouchEvent) {
        if (sibuk || aktif) return;
        if (e.touches.length !== 1) return;
        const gulir = document.scrollingElement || document.documentElement;
        if (gulir.scrollTop > 0 || window.scrollY > 0) return;
        if (document.querySelector('dialog[open]')) return;
        const sasaran = e.target instanceof Element ? e.target : null;
        if (sasaran && sasaran.closest('input, textarea, select, [contenteditable="true"]')) return;
        aktif = true;
        mulaiY = e.touches[0].clientY;
        mulaiX = e.touches[0].clientX;
      }

      function onMove(e: TouchEvent) {
        if (!aktif || e.touches.length !== 1) return;
        const deltaY = e.touches[0].clientY - mulaiY;
        const deltaX = e.touches[0].clientX - mulaiX;
        // Geser mendatar lebih dominan: biarkan halaman bergulir seperti biasa.
        if (Math.abs(deltaX) > Math.abs(deltaY) && tarik === 0) {
          aktif = false;
          return;
        }
        if (deltaY <= 0) {
          if (tarik > 0) gambar(0, true);
          return;
        }
        // Tahan gulir bawaan hanya selama jari menarik ke bawah dari puncak.
        if (e.cancelable) e.preventDefault();
        gambar(Math.min(BATAS, deltaY * RESISTENSI), false);
      }

      function onEnd() {
        if (!aktif) return;
        aktif = false;
        if (tarik >= AMBANG) void segarkan();
        else pulihkan();
      }

      ukurKepala();
      let pengamat: ResizeObserver | undefined;
      if (typeof ResizeObserver !== 'undefined' && kepala) {
        pengamat = new ResizeObserver(ukurKepala);
        pengamat.observe(kepala);
      }
      window.addEventListener('resize', ukurKepala);
      document.addEventListener('touchstart', onStart, { passive: true });
      document.addEventListener('touchmove', onMove, { passive: false });
      document.addEventListener('touchend', onEnd);
      document.addEventListener('touchcancel', onEnd);

      return function () {
        window.removeEventListener('resize', ukurKepala);
        document.removeEventListener('touchstart', onStart);
        document.removeEventListener('touchmove', onMove);
        document.removeEventListener('touchend', onEnd);
        document.removeEventListener('touchcancel', onEnd);
        if (pengamat) pengamat.disconnect();
      };
    },
    [userId]
  );

  return (
    <div ref={ref} className="ku-tarik" data-state="diam">
      <div className="ku-tarik-isi">
        <div className="ku-loader" aria-hidden="true">
          <div className="ku-loader-circle" />
          <div className="ku-loader-circle" />
          <div className="ku-loader-circle" />
          <div className="ku-loader-circle" />
        </div>
        {/* aria-live menempel pada teksnya sendiri supaya pengumuman terbaca
            setiap kali kalimat berganti, bukan hanya saat pita dipasang. */}
        <span className="ku-tarik-teks" role="status" aria-live="polite" aria-label="Pembaruan data">
          Tarik untuk memperbarui
        </span>
      </div>
    </div>
  );
}
