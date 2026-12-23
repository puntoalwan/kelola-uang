/* Odometer saldo + animasi angka */

import { $, motionMinimal } from './util';

type Kolom = { kind: 'd'; node: HTMLSpanElement; strip: HTMLSpanElement; digit: number } | { kind: 's'; node: HTMLSpanElement };
type ElNilai = HTMLElement & { _nilai?: number };

/* ---------- Muat-lebar saldo ----------
   Angka saldo tumbuh ke kanan seiring nilainya. Kalau melebihi lebar kolom,
   nominal mengecil sendiri supaya tidak menimpa kolom kanan. Semua bagian
   angka memakai satuan em, jadi mengecilkan font mengecilkan lebar total
   dengan perbandingan yang sama: cukup satu kali ukur, tanpa iterasi.

   Lebar alami diukur dari posisi anak-anak elemen aslinya dalam keadaan nowrap
   sementara. Lebar scrollWidth tidak dipakai karena flex akan menyusutkan
   digit, sehingga lebarnya selalu terlihat pas dan pengecilan tidak pernah
   terjadi. */
const SKALA_MIN = 0.42;

function pasangFit(el: HTMLElement): () => void {
  let terakhir = -1;

  /* Lebar baris nyata, diukur dari anak-anak elemen aslinya. Diukur dalam
     keadaan nowrap sementara supaya semua bagian angka berada di satu baris.
     Cara ini dipakai, bukan klon, karena klon diukur di luar konteks tata
     letak aslinya dan selisih pecahan pikselnya cukup untuk memaksa baris
     baru. Digit dikunci flex-basis 1ch, jadi tidak menyusut saat diukur. */
  function lebarBaris(skala: number): number {
    const sisa = el.style.flexWrap;
    el.style.flexWrap = 'nowrap';
    let minX = Infinity;
    let maxX = -Infinity;
    const anak = el.children;
    for (let i = 0; i < anak.length; i++) {
      const r = (anak[i] as HTMLElement).getBoundingClientRect();
      if (!r.width && !r.height) continue;
      if (r.left < minX) minX = r.left;
      if (r.right > maxX) maxX = r.right;
    }
    el.style.flexWrap = sisa;
    if (!isFinite(minX) || !isFinite(maxX)) return 0;
    return (maxX - minX) / (skala || 1);
  }

  function pasang(skala: number): void {
    skala = Math.floor(skala * 1000) / 1000;
    if (skala === terakhir) return;
    terakhir = skala;
    el.style.setProperty('--hero-fit', String(skala));
  }

  function ukur(): void {
    const tersedia = el.clientWidth;
    if (!tersedia) return;
    const sekarang = parseFloat(getComputedStyle(el).getPropertyValue('--hero-fit')) || 1;
    const alami = lebarBaris(sekarang);
    if (!alami) return;
    /* Sisakan 1px: sisa pecahan piksel tidak boleh memaksa baris baru. */
    let skala = Math.min(1, Math.max(SKALA_MIN, (tersedia - 1) / alami));
    pasang(skala);
    /* Verifikasi: ukur lagi pada skala yang baru dipakai, koreksi bila perlu. */
    for (let n = 0; n < 3; n++) {
      const lebar = lebarBaris(skala) * skala;
      if (lebar <= tersedia - 0.5) break;
      skala = Math.max(SKALA_MIN, skala * ((tersedia - 1) / lebar));
      pasang(skala);
    }
  }
  /* Ukur setelah DOM dan font siap, lalu sekali lagi saat font tertunda. */
  ukur();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(ukur);
  return ukur;
}
/* ---------- Penggulung saldo: setiap digit bergulir seperti odometer ---------- */
export function makeBalance(el: HTMLElement): { render: (value: string) => void } {
  let cols: (Kolom | undefined)[] = [];
  const ukur = pasangFit(el);
  let raf = 0;
  window.addEventListener('resize', function () {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(ukur);
  });

  function bagianTetap(negatif: boolean): DocumentFragment {
    const frag = document.createDocumentFragment();
    if (negatif) {
      const tanda = document.createElement('span');
      tanda.className = 'tanda';
      tanda.setAttribute('aria-hidden', 'true');
      tanda.textContent = '−';
      frag.appendChild(tanda);
    }
    const rp = document.createElement('span');
    rp.className = 'rp';
    rp.setAttribute('aria-hidden', 'true');
    rp.textContent = 'Rp';
    frag.appendChild(rp);
    return frag;
  }

  function render(value: string): void {
    const negatif = value.charAt(0) === '-';
    const angka = negatif ? value.slice(1) : value;
    const sr = $('saldo-sr');
    if (sr) sr.textContent = negatif ? 'minus Rp' + angka : 'Rp' + angka;

    /* Mode tanpa animasi: tetap memakai span yang sama supaya gaya Rp,
       tanda minus, dan lebar digitnya tidak berubah. */
    if (motionMinimal()) {
      el.textContent = '';
      el.appendChild(bagianTetap(negatif));
      const teks = document.createElement('span');
      teks.className = 'saldo-teks';
      teks.textContent = angka;
      el.appendChild(teks);
      cols = [];
      ukur();
      return;
    }

    const chars = angka.split('').reverse();
    const next: (Kolom | undefined)[] = [];
    const frag = document.createDocumentFragment();
    for (let i = chars.length - 1; i >= 0; i--) {
      const ch = chars[i];
      if (/\d/.test(ch)) {
        const d = +ch;
        const prev = cols[i];
        if (prev && prev.kind === 'd') {
          prev.strip.style.translate = '0 ' + (-d) + 'em';
          next[i] = prev;
          frag.appendChild(prev.node);
        } else {
          const cell = document.createElement('span');
          cell.className = 'digit';
          const strip = document.createElement('span');
          strip.className = 'strip';
          for (let n = 0; n < 10; n++) {
            const s = document.createElement('span');
            s.textContent = String(n);
            strip.appendChild(s);
          }
          cell.appendChild(strip);
          strip.style.transition = 'none';
          strip.style.translate = '0 ' + (-d) + 'em';
          void cell.offsetHeight;
          requestAnimationFrame(function (st) { return function () { st.style.transition = ''; }; }(strip));
          next[i] = { kind: 'd', node: cell, strip: strip, digit: d };
          frag.appendChild(cell);
        }
      } else {
        const sep = document.createElement('span');
        sep.className = 'sep';
        sep.textContent = ch;
        next[i] = { kind: 's', node: sep };
        frag.appendChild(sep);
      }
    }
    cols = next;
    el.textContent = '';
    el.appendChild(bagianTetap(negatif));
    el.appendChild(frag);
    ukur();
  }
  return { render: render };
}

export function animasiAngka(el: HTMLElement, target: number, format: (v: number) => string): void {
  const awal = (el as ElNilai)._nilai || 0;
  (el as ElNilai)._nilai = target;
  if (motionMinimal() || awal === target) { el.textContent = format(target); return; }
  const t0 = performance.now();
  const dur = 500;
  function langkah(now: number): void {
    const p = Math.min((now - t0) / dur, 1);
    const e = 1 - Math.pow(1 - p, 3);
    el.textContent = format(Math.round(awal + (target - awal) * e));
    if (p < 1) requestAnimationFrame(langkah);
  }
  requestAnimationFrame(langkah);
}
