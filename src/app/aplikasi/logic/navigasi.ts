/* Navigasi lima tampilan + animasi masuk + indikator nav
   (port dua blok script: pengalihan via hash & animasi bertahap) */

import { LIHAT, type NamaLihat } from './tipe';
import { dengar } from './registry';
import { bacaReducedMotionSekarang } from './util';
import { renderTampilan } from './render';

type DokumenDenganViewTransition = Document & {
  startViewTransition?: (ubah: () => void) => void;
};

/* ---------- Animasi masuk bertahap ---------- */
function tandai(el: HTMLElement | null): void {
  if (!el || !el.children) return;
  let i = 0;
  Array.prototype.forEach.call(el.children, function (anak: HTMLElement) {
    if (anak.matches('.panel, .grafik, .ringkasan-baris, h2')) {
      anak.classList.add('masuk');
      anak.style.setProperty('--i', String(i++));
    }
  });
}

/* ---------- Indikator nav bergeser ---------- */
let indikator: HTMLElement | null = null;

function indikatorKe(a?: HTMLAnchorElement): void {
  if (!indikator) return;
  const aktif = a || document.querySelector<HTMLAnchorElement>('.nav-main a[aria-current="page"]');
  if (!aktif) {
    indikator.style.opacity = '0';
    return;
  }
  indikator.style.opacity = '1';
  indikator.style.inlineSize = aktif.offsetWidth + 'px';
  indikator.style.transform = 'translateX(' + aktif.offsetLeft + 'px)';
}

function segarkan(): void {
  const terlihat = document.querySelector<HTMLElement>('.lihat:not([hidden])');
  tandai(terlihat);
  indikatorKe();
}

/* ---------- Pengalihan tampilan via hash ---------- */
function normalNama(hash: string): string {
  return (hash || '').replace(/^#/, '').replace(/^lihat-/, '');
}

function namaDariHash(): NamaLihat {
  const h = normalNama(location.hash);
  return (LIHAT as readonly string[]).indexOf(h) !== -1 ? (h as NamaLihat) : 'ringkasan';
}

function tampilkan(nama: string, fokus: boolean): void {
  LIHAT.forEach(function (n) {
    const el = document.getElementById('lihat-' + n);
    if (el) el.hidden = n !== nama;
  });
  const navs = document.querySelectorAll<HTMLAnchorElement>('.nav-main a');
  navs.forEach(function (a) {
    const href = normalNama(a.getAttribute('href') || '');
    if (href === nama) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  renderTampilan(nama);
  segarkan();
  if (fokus) {
    const panel = document.getElementById('lihat-' + nama);
    const judul = panel && panel.querySelector<HTMLElement>('h2');
    if (judul) {
      judul.setAttribute('tabindex', '-1');
      judul.focus({ preventScroll: true });
    }
    window.scrollTo({ top: 0, behavior: bacaReducedMotionSekarang() ? 'auto' : 'smooth' });
  }
}

/* Publik: pindah tampilan dari tombol lain (mis. Pasang target tabungan). */
export function pindahLihat(nama: string, fokus: boolean): void {
  tampilkan(nama, fokus);
}

/* Pasang pendengar navigasi + tandai panel awal; pendengar tercatat di registry. */
export function initNavigasi(): void {
  const semuaTautan = document.querySelectorAll<HTMLAnchorElement>('.nav-main a, a[data-lihat]');
  indikator = document.querySelector<HTMLElement>('.nav-indikator');

  /* Panel awal langsung diberi animasi masuk */
  const awal = document.querySelector<HTMLElement>('.lihat:not([hidden])');
  if (awal) {
    awal.querySelectorAll<HTMLElement>('.panel').forEach(function (p: HTMLElement) {
      p.classList.add('masuk');
      p.style.setProperty('--i', '0');
    });
  }

  dengar(window, 'resize', function () { indikatorKe(); }, { passive: true });
  dengar(window, 'load', function () { indikatorKe(); });

  dengar(document, 'click', function (e) {
    const target = e.target as Element;
    const a = target.closest && target.closest('.nav-main a');
    if (a) setTimeout(function () { indikatorKe(a as HTMLAnchorElement); }, 30);
  }, true);

  semuaTautan.forEach(function (a) {
    dengar(a, 'click', function (e) {
      const nama = normalNama(a.getAttribute('href') || '');
      if ((LIHAT as readonly string[]).indexOf(nama) === -1) return;
      e.preventDefault();
      if (normalNama(location.hash) !== nama) history.pushState(null, '', '#lihat-' + nama);
      const doc = document as DokumenDenganViewTransition;
      if (doc.startViewTransition && !bacaReducedMotionSekarang()) {
        doc.startViewTransition(function () { tampilkan(nama, true); });
      } else {
        tampilkan(nama, true);
      }
    });
  });

  dengar(window, 'popstate', function () { tampilkan(namaDariHash(), true); });
  tampilkan(namaDariHash(), false);
}
