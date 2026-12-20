/* Navigasi lima tampilan + pengalihan via hash
   (port dua blok script: pengalihan via hash & indikator nav) */

import { LIHAT, type NamaLihat } from './tipe';
import { dengar } from './registry';
import { renderTampilan } from './render';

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
  /* Animasi masuk hanya saat tab benar-benar diganti, bukan pada muat pertama:
     kelas dilepas lalu dipasang lagi agar animasi ikut berjalan ulang. */
  const panelAktif = document.getElementById('lihat-' + nama);
  if (fokus && panelAktif) {
    panelAktif.classList.remove('lihat--masuk');
    void panelAktif.offsetWidth;
    panelAktif.classList.add('lihat--masuk');
  }
  if (fokus) {
    const panel = document.getElementById('lihat-' + nama);
    const judul = panel && panel.querySelector<HTMLElement>('h2');
    if (judul) {
      judul.setAttribute('tabindex', '-1');
      judul.focus({ preventScroll: true });
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }
}

/* Publik: pindah tampilan dari tombol lain (mis. Pasang target tabungan). */
export function pindahLihat(nama: string, fokus: boolean): void {
  tampilkan(nama, fokus);
}

/* Pasang pendengar navigasi; pendengar tercatat di registry. */
export function initNavigasi(): void {
  const semuaTautan = document.querySelectorAll<HTMLAnchorElement>('.nav-main a, a[data-lihat]');

  semuaTautan.forEach(function (a) {
    dengar(a, 'click', function (e) {
      const nama = normalNama(a.getAttribute('href') || '');
      if ((LIHAT as readonly string[]).indexOf(nama) === -1) return;
      e.preventDefault();
      if (normalNama(location.hash) !== nama) history.pushState(null, '', '#lihat-' + nama);
      /* Tanpa View Transition: panel berganti langsung, tanpa crossfade yang
         membuat teks sempat memudar. */
      tampilkan(nama, true);
    });
  });

  dengar(window, 'popstate', function () { tampilkan(namaDariHash(), true); });
  tampilkan(namaDariHash(), false);
}
