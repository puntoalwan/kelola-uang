/* Odometer saldo + animasi angka */

import { $, motionMinimal } from './util';

type Kolom = { kind: 'd'; node: HTMLSpanElement; strip: HTMLSpanElement; digit: number } | { kind: 's'; node: HTMLSpanElement };
type ElNilai = HTMLElement & { _nilai?: number };

/* ---------- Penggulung saldo: setiap digit bergulir seperti odometer ---------- */
export function makeBalance(el: HTMLElement): { render: (value: string) => void } {
  let cols: (Kolom | undefined)[] = [];
  function render(value: string): void {
    const sr = $('saldo-sr');
    if (sr) sr.textContent = 'Rp' + value;
    if (motionMinimal()) { el.textContent = 'Rp' + value; return; }
    const chars = value.split('').reverse();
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
    while (el.childNodes.length > 1) {
      const anak = el.lastChild;
      if (!anak) break;
      el.removeChild(anak);
    }
    el.appendChild(frag);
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
