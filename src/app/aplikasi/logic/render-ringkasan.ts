/* Render tampilan ringkasan: stat saldo, perbandingan bulan, grafik aliran, tren */

import { data } from './state';
import { makeBalance, animasiAngka } from './odometer';
import { $, fmtRupiah, fmtBulat, fmtTanggal, fmtBulan, fmtKompak, kunciBulan, motionMinimal } from './util';
import type { Transaksi } from './tipe';

let saldoEl: { render: (v: string) => void } | null = null;
let namaPengguna = '';

/* Dipasang di init: odometer membutuhkan elemen hero-saldo. */
export function pasangSaldo(): void {
  saldoEl = makeBalance($('hero-saldo'));
}

/* Nama panggilan dari akun; dipakai banner sapaan di Ringkasan. */
export function aturNama(nama: string): void {
  namaPengguna = String(nama || '').trim().slice(0, 30);
  if (document.getElementById('sapa-nama')) renderSapaan();
}

function salamWaktu(): string {
  const jam = new Date().getHours();
  return 'Selamat ' + (jam < 4 ? 'malam' : jam < 11 ? 'pagi' : jam < 15 ? 'siang' : jam < 19 ? 'sore' : 'malam');
}

function kunciHari(d: Date): string {
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

const fmtSapaTanggal = new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long' });
const fmtPendekTanggal = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short' });

/* Banner sapaan: nama, konteks bulan berjalan, dan CTA catat pengeluaran. */
export function renderSapaan(): void {
  const elNama = document.getElementById('sapa-nama');
  if (!elNama) return;
  const nama = namaPengguna;
  const kini = new Date();
  const kunci = kunciBulan(kini);
  const hariIni = kunciHari(kini);

  $('sapa-waktu').textContent = salamWaktu() + ' · ' + fmtSapaTanggal.format(kini);
  elNama.textContent = nama || 'Sobat Uang';
  $('sapa-awal').textContent = nama ? nama.charAt(0).toUpperCase() : 'Rp';
  const btnNama = document.getElementById('sapa-nama-ubah');
  if (btnNama) btnNama.textContent = nama ? 'Ubah nama' : 'Isi nama';

  let ket = '';
  if (!nama) {
    ket = 'Isi nama panggilanmu dulu, biar sapaan dan ringkasan di sini terasa milikmu sendiri.';
  } else if (!data.transaksi.length) {
    ket = 'Mulai dari catatan pertama hari ini. Saldo, anggaran, dan skor kesehatan langsung terhitung otomatis.';
  } else {
    let masukBulan = 0;
    let keluarBulan = 0;
    let keluarHari = 0;
    const perKategori: Record<string, number> = {};
    data.transaksi.forEach(function (t) {
      if (t.tanggal.slice(0, 7) === kunci) {
        if (t.jenis === 'masuk') masukBulan += t.jumlah;
        else if (t.jenis === 'keluar') {
          keluarBulan += t.jumlah;
          perKategori[t.kategori] = (perKategori[t.kategori] || 0) + t.jumlah;
          if (t.tanggal === hariIni) keluarHari += t.jumlah;
        }
      }
    });
    let lewat = 0;
    Object.keys(data.anggaran).forEach(function (k) {
      if (data.anggaran[k] > 0 && (perKategori[k] || 0) > data.anggaran[k]) lewat++;
    });
    if (lewat > 0) {
      ket = lewat + ' kategori sudah lewat anggaran bulan ini. Cek di tab Anggaran, ya.';
    } else if (keluarHari > 0) {
      ket = 'Hari ini sudah keluar ' + fmtRupiah.format(keluarHari) + '. Sisa uang bulan ini ' +
        fmtRupiah.format(Math.max(0, masukBulan - keluarBulan)) + '.';
    } else if (masukBulan > 0 && keluarBulan === 0) {
      ket = 'Pemasukan bulan ini sudah tercatat, pengeluaran belum ada. Sisa ' +
        fmtRupiah.format(masukBulan) + '.';
    } else if (keluarBulan > 0) {
      ket = 'Belum ada pengeluaran hari ini. Total pengeluaran bulan ini ' + fmtRupiah.format(keluarBulan) + '.';
    } else {
      ket = 'Belum ada catatan bulan ini. Yuk catat pengeluaran atau pemasukan pertamamu.';
    }
  }
  $('sapa-ket').textContent = ket;
}

/* ---------- Filter ---------- */
export function bacaFilter(): { bulan: string; jenis: string; cari: string } {
  return {
    bulan: $<HTMLSelectElement>('filter-bulan').value,
    jenis: $<HTMLSelectElement>('filter-jenis').value,
    cari: $<HTMLInputElement>('filter-cari').value.trim().toLowerCase()
  };
}

export function terapkanFilter(list: Transaksi[]): Transaksi[] {
  const f = bacaFilter();
  return list.filter(function (t) {
    if (f.bulan !== 'semua' && t.tanggal.slice(0, 7) !== f.bulan) return false;
    if (f.jenis !== 'semua' && t.jenis !== f.jenis) return false;
    if (f.cari && t.keterangan.toLowerCase().indexOf(f.cari) === -1) return false;
    return true;
  });
}

export function isiPilihanBulan(): void {
  const sel = $<HTMLSelectElement>('filter-bulan');
  const ring = $<HTMLSelectElement>('ring-bulan');
  const bulan: Record<string, boolean> = {};
  data.transaksi.forEach(function (t) { bulan[t.tanggal.slice(0, 7)] = true; });
  const keys = Object.keys(bulan).sort().reverse();
  const opsi = '<option value="semua">Semua bulan</option>';
  [sel, ring].forEach(function (s) {
    const nilai = s.value;
    s.innerHTML = opsi;
    keys.forEach(function (k) {
      const opt = document.createElement('option');
      opt.value = k;
      opt.textContent = fmtBulan.format(new Date(k + '-01T00:00:00'));
      s.appendChild(opt);
    });
    if (nilai && (nilai === 'semua' || keys.indexOf(nilai) !== -1)) s.value = nilai;
    else if (!nilai && keys.length) s.value = keys[0];
  });
  /* Dua pilihan bulan (Ringkasan & Transaksi) selalu berbagi satu nilai. */
  if (ring.value !== sel.value) ring.value = sel.value;
}

/* ---------- Render stat hero ---------- */
export function renderStat(): void {
  const f = bacaFilter();
  const terpilih = terapkanFilter(data.transaksi);
  let masuk = 0, keluar = 0;
  terpilih.forEach(function (t) {
    if (t.jenis === 'masuk') masuk += t.jumlah;
    else if (t.jenis === 'keluar') keluar += t.jumlah;
  });
  /* Transfer hanya pindah antar akun: tidak menggerakkan saldo. */
  const saldo = data.transaksi.reduce(function (acc, t) {
    if (t.jenis === 'transfer') return acc;
    return acc + (t.jenis === 'masuk' ? t.jumlah : -t.jumlah);
  }, 0);
  if (saldoEl) saldoEl.render(fmtBulat.format(saldo));
  const namaBulan = f.bulan === 'semua' ? '' : ' ' + fmtBulan.format(new Date(f.bulan + '-01T00:00:00'));
  $('label-masuk').textContent = (f.bulan === 'semua' ? 'Total masuk' : 'Masuk') + namaBulan;
  $('label-keluar').textContent = (f.bulan === 'semua' ? 'Total keluar' : 'Keluar') + namaBulan;
  animasiAngka($('stat-masuk'), masuk, function (v) { return '+' + fmtRupiah.format(v); });
  animasiAngka($('stat-keluar'), keluar, function (v) { return '−' + fmtRupiah.format(v); });

  $('hero-ket').textContent = f.bulan === 'semua'
    ? 'total sepanjang waktu'
    : 'total sepanjang waktu · tabel menampilkan ' + fmtBulan.format(new Date(f.bulan + '-01T00:00:00'));
  renderBanding(f, masuk, keluar);
}

function renderBanding(f: { bulan: string }, masuk: number, keluar: number): void {
  const el = $('entri-banding');
  if (f.bulan === 'semua') { el.hidden = true; return; }
  const d = new Date(f.bulan + '-01T00:00:00');
  d.setMonth(d.getMonth() - 1);
  const kunciLalu = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
  let masukLalu = 0, keluarLalu = 0;
  data.transaksi.forEach(function (t) {
    if (t.tanggal.slice(0, 7) === kunciLalu) {
      if (t.jenis === 'masuk') masukLalu += t.jumlah;
      else if (t.jenis === 'keluar') keluarLalu += t.jumlah;
    }
  });
  if (masukLalu === 0 && keluarLalu === 0) { el.hidden = true; return; }
  const namaLalu = fmtBulan.format(new Date(kunciLalu + '-01T00:00:00'));
  const bagian: string[] = [];
  if (masuk > 0 && masukLalu > 0) {
    const pm = Math.round((masuk - masukLalu) / masukLalu * 100);
    bagian.push('masuk ' + selisih(pm, pm >= 0));
  }
  if (keluar > 0 && keluarLalu > 0) {
    const pk = Math.round((keluar - keluarLalu) / keluarLalu * 100);
    bagian.push('keluar ' + selisih(pk, pk < 0));
  }
  if (!bagian.length) { el.hidden = true; return; }
  el.hidden = false;
  el.innerHTML = '';
  el.appendChild(document.createTextNode('Dibanding ' + namaLalu + ': '));
  bagian.forEach(function (b, i) {
    if (i) el.appendChild(document.createTextNode(', '));
    const span = document.createElement('span');
    span.innerHTML = b;
    el.appendChild(span);
  });
}

function selisih(pct: number, membaik: boolean): string {
  const kelas = membaik ? 'baik' : 'memburuk';
  if (pct === 0) return '<span class="baik">tetap sama</span>';
  return '<span class="' + kelas + '">' + Math.abs(pct) + '% ' + (pct > 0 ? 'naik' : 'turun') + '</span>';
}

/* Kerangka grafik saat belum ada data: garis grid tipis + garis putus-putus
   sebagai "telah terisi nanti", tetap informatif secara visual. */
function gambarKerangka(body: HTMLElement): void {
  const NS = 'http://www.w3.org/2000/svg';
  const W = 640, H = 220, PL = 52, PR = 14, PT = 16, PB = 28;
  const Y = function (t: number) { return PT + (H - PT - PB) * t; };
  body.innerHTML = '';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
  svg.setAttribute('class', 'grafik-kerangka');
  svg.setAttribute('aria-hidden', 'true');
  for (let g = 0; g <= 4; g++) {
    const line = document.createElementNS(NS, 'line');
    line.setAttribute('x1', String(PL)); line.setAttribute('x2', String(W - PR));
    line.setAttribute('y1', String(Y(g / 4))); line.setAttribute('y2', String(Y(g / 4)));
    line.setAttribute('class', 'garis-grid');
    svg.appendChild(line);
  }
  const jalan = document.createElementNS(NS, 'line');
  jalan.setAttribute('x1', String(PL)); jalan.setAttribute('x2', String(W - PR));
  jalan.setAttribute('y1', String(Y(0.5))); jalan.setAttribute('y2', String(Y(0.5)));
  jalan.setAttribute('class', 'garis-kerangka');
  svg.appendChild(jalan);
  [0.18, 0.5, 0.82].forEach(function (t) {
    const c = document.createElementNS(NS, 'circle');
    c.setAttribute('cx', String(PL + (W - PL - PR) * t));
    c.setAttribute('cy', String(Y(0.5)));
    c.setAttribute('r', '4');
    c.setAttribute('class', 'titik-kerangka');
    svg.appendChild(c);
  });
  body.appendChild(svg);
}

/* ---------- Grafik aliran saldo ---------- */
export function renderGrafik(): void {
  const f = bacaFilter();
  const body = $('grafik-body');
  const kosong = $('grafik-kosong');
  const teks = $('grafik-kosong-teks');
  const sumber = data.transaksi.filter(function (t) {
    return f.bulan === 'semua' || t.tanggal.slice(0, 7) === f.bulan;
  });
  if (sumber.length === 0) {
    gambarKerangka(body);
    teks.textContent = 'Belum ada catatan pada periode ini. Grafiknya menunggu catatan pertama Anda.';
    kosong.hidden = false;
    $('btn-kosong-contoh').hidden = data.transaksi.length > 0;
    return;
  }

  const perHari: Record<string, number> = {};
  sumber.forEach(function (t) {
    if (t.jenis === 'transfer') return;
    perHari[t.tanggal] = (perHari[t.tanggal] || 0) + (t.jenis === 'masuk' ? t.jumlah : -t.jumlah);
  });
  const tanggal = Object.keys(perHari).sort();
  let berjalan = 0;
  if (f.bulan !== 'semua') {
    berjalan = data.transaksi.reduce(function (acc, t) {
      if (t.jenis === 'transfer' || t.tanggal.slice(0, 7) >= f.bulan) return acc;
      return acc + (t.jenis === 'masuk' ? t.jumlah : -t.jumlah);
    }, 0);
  }
  const poin = tanggal.map(function (k) {
    berjalan += perHari[k];
    return { t: k, v: berjalan };
  });
  if (poin.length < 2) {
    gambarKerangka(body);
    teks.textContent = 'Belum cukup titik untuk menggambar grafik pada periode ini. Catat beberapa hari lagi.';
    kosong.hidden = false;
    $('btn-kosong-contoh').hidden = data.transaksi.length > 0;
    return;
  }
  kosong.hidden = true;

  const W = 640, H = 220, PL = 52, PR = 14, PT = 16, PB = 28;
  const nilai = poin.map(function (p) { return p.v; });
  let min = Math.min.apply(null, nilai.concat([0]));
  let max = Math.max.apply(null, nilai.concat([0]));
  const rentang = (max - min) || Math.abs(max) || 1;
  if (max > 0) max += rentang * 0.1;
  if (min < 0) min -= rentang * 0.1;
  const X = function (i: number) { return PL + (W - PL - PR) * (i / (poin.length - 1)); };
  const Y = function (v: number) { return PT + (H - PT - PB) * (1 - (v - min) / (max - min)); };

  const NS = 'http://www.w3.org/2000/svg';
  body.innerHTML = '';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label',
    'Grafik aliran saldo: dari ' + fmtRupiah.format(poin[0].v) + ' menjadi ' +
    fmtRupiah.format(poin[poin.length - 1].v) + ' dalam ' + poin.length + ' hari tercatat.');

  const defs = document.createElementNS(NS, 'defs');
  defs.innerHTML = '<linearGradient id="gradArea" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0" stop-color="var(--accent)" stop-opacity="0.35"/>' +
    '<stop offset="1" stop-color="var(--accent)" stop-opacity="0"/></linearGradient>';
  svg.appendChild(defs);

  const gridN = 4;
  for (let g = 0; g <= gridN; g++) {
    const v = min + (max - min) * (g / gridN);
    const y = Y(v);
    const line = document.createElementNS(NS, 'line');
    line.setAttribute('x1', String(PL)); line.setAttribute('x2', String(W - PR));
    line.setAttribute('y1', String(y)); line.setAttribute('y2', String(y));
    line.setAttribute('class', 'garis-grid');
    svg.appendChild(line);
    const label = document.createElementNS(NS, 'text');
    label.setAttribute('x', String(PL - 8)); label.setAttribute('y', String(y + 4));
    label.setAttribute('text-anchor', 'end');
    label.setAttribute('class', 'teks-grid');
    label.textContent = fmtKompak.format(v);
    svg.appendChild(label);
  }

  const labelX: number[] = [];
  if (poin.length <= 8) {
    for (let xi = 0; xi < poin.length; xi++) labelX.push(xi);
  } else {
    labelX.push(0, Math.floor((poin.length - 1) / 2), poin.length - 1);
  }
  labelX.forEach(function (xi) {
    const t = document.createElementNS(NS, 'text');
    t.setAttribute('x', String(X(xi))); t.setAttribute('y', String(H - 8));
    t.setAttribute('text-anchor', xi === 0 ? 'start' : xi === poin.length - 1 ? 'end' : 'middle');
    t.setAttribute('class', 'teks-grid');
    t.textContent = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short' })
      .format(new Date(poin[xi].t + 'T00:00:00'));
    svg.appendChild(t);
  });

  if (min < 0 && max > 0) {
    const nol = document.createElementNS(NS, 'line');
    nol.setAttribute('x1', String(PL)); nol.setAttribute('x2', String(W - PR));
    nol.setAttribute('y1', String(Y(0))); nol.setAttribute('y2', String(Y(0)));
    nol.setAttribute('class', 'garis-nol');
    svg.appendChild(nol);
  }

  const dLine = poin.map(function (p, i) { return (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(p.v).toFixed(1); }).join(' ');
  const dArea = dLine + ' L' + X(poin.length - 1).toFixed(1) + ' ' + Y(min).toFixed(1) +
    ' L' + X(0).toFixed(1) + ' ' + Y(min).toFixed(1) + ' Z';

  const area = document.createElementNS(NS, 'path');
  area.setAttribute('d', dArea);
  area.setAttribute('fill', 'url(#gradArea)');
  area.setAttribute('class', 'area-saldo');
  svg.appendChild(area);

  const path = document.createElementNS(NS, 'path');
  path.setAttribute('d', dLine);
  path.setAttribute('class', 'garis-saldo');
  path.setAttribute('pathLength', '1');
  svg.appendChild(path);

  poin.forEach(function (p, i) {
    const c = document.createElementNS(NS, 'circle');
    c.setAttribute('cx', String(X(i))); c.setAttribute('cy', String(Y(p.v)));
    c.setAttribute('r', String(3.5));
    c.setAttribute('class', 'titik');
    if (!motionMinimal()) {
      c.style.opacity = '0';
      c.style.transition = 'opacity 0.3s ' + Math.min(i * 30, 500) + 'ms';
    }
    svg.appendChild(c);
  });

  const akhir = poin[poin.length - 1];
  const labelAkhir = document.createElementNS(NS, 'text');
  labelAkhir.setAttribute('x', String(X(poin.length - 1)));
  labelAkhir.setAttribute('y', String(Math.max(Y(akhir.v) - 12, PT + 10)));
  labelAkhir.setAttribute('text-anchor', 'end');
  labelAkhir.setAttribute('class', 'label-akhir');
  labelAkhir.textContent = fmtKompak.format(akhir.v);
  svg.appendChild(labelAkhir);

  const xLine = document.createElementNS(NS, 'line');
  xLine.setAttribute('y1', String(PT)); xLine.setAttribute('y2', String(H - PB));
  xLine.setAttribute('class', 'garis-x');
  svg.appendChild(xLine);

  body.appendChild(svg);

  if (!motionMinimal()) {
    path.style.strokeDasharray = '1';
    path.style.strokeDashoffset = '1';
    area.style.opacity = '0';
    area.style.transition = 'opacity 0.6s 0.4s';
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        path.style.transition = 'stroke-dashoffset 0.9s cubic-bezier(0.22, 1, 0.36, 1)';
        path.style.strokeDashoffset = '0';
        area.style.opacity = '1';
        poin.forEach(function (_p, i) {
          const titik = svg.querySelectorAll('.titik')[i];
          if (titik) (titik as SVGElement).style.opacity = '1';
        });
      });
    });
  }

  const tip = document.createElement('div');
  tip.className = 'grafik-tip';
  tip.setAttribute('aria-hidden', 'true');
  body.appendChild(tip);

  svg.addEventListener('pointermove', function (e) {
    const r = svg.getBoundingClientRect();
    const px = (e.clientX - r.left) * (W / r.width);
    let terdekat = 0, jarak = Infinity;
    poin.forEach(function (p, i) {
      const d = Math.abs(X(i) - px);
      if (d < jarak) { jarak = d; terdekat = i; }
    });
    tip.textContent = fmtTanggal.format(new Date(poin[terdekat].t + 'T00:00:00')) + ' · ' + fmtRupiah.format(poin[terdekat].v);
    tip.style.left = (X(terdekat) / W * 100) + '%';
    tip.style.top = (Y(poin[terdekat].v) / H * 100) + '%';
    tip.classList.add('show');
    xLine.setAttribute('x1', String(X(terdekat)));
    xLine.setAttribute('x2', String(X(terdekat)));
    xLine.classList.add('show');
  });
  svg.addEventListener('pointerleave', function () {
    tip.classList.remove('show');
    xLine.classList.remove('show');
  });
}

/* ---------- Potret bulan ini: ritme pengeluaran + proyeksi ---------- */
export function renderWawasan(): void {
  const body = document.getElementById('wawasan-batang');
  if (!body) return;
  const f = bacaFilter();
  const kini = new Date();
  const kunciKini = kunciBulan(kini);
  const hariIni = kunciHari(kini);
  const periode = f.bulan === 'semua' ? kunciKini : f.bulan;
  const awalBulan = new Date(periode + '-01T00:00:00');
  const tahun = awalBulan.getFullYear();
  const bulan = awalBulan.getMonth();
  const jumlahHari = new Date(tahun, bulan + 1, 0).getDate();
  const berjalan = periode === kunciKini ? kini.getDate() : (awalBulan <= kini ? jumlahHari : 0);

  const perHari: Record<string, number> = {};
  const perKategori: Record<string, number> = {};
  let totalKeluar = 0;
  let jumlahTrx = 0;
  data.transaksi.forEach(function (t) {
    if (t.jenis !== 'keluar' || t.tanggal.slice(0, 7) !== periode) return;
    totalKeluar += t.jumlah;
    jumlahTrx++;
    perHari[t.tanggal] = (perHari[t.tanggal] || 0) + t.jumlah;
    perKategori[t.kategori] = (perKategori[t.kategori] || 0) + t.jumlah;
  });

  const hariEfektif = Math.max(1, berjalan);
  const rata = totalKeluar / hariEfektif;
  const proyeksi = berjalan > 0 ? Math.round(rata * jumlahHari) : 0;

  let kategoriTop = '';
  let nilaiTop = 0;
  Object.keys(perKategori).forEach(function (k) {
    if (perKategori[k] > nilaiTop) { kategoriTop = k; nilaiTop = perKategori[k]; }
  });

  $('wawasan-periode').textContent = fmtBulan.format(awalBulan) +
    (berjalan > 0 ? ' · ' + berjalan + ' hari berjalan' : ' · belum mulai');
  $('wawasan-total').textContent = fmtRupiah.format(totalKeluar);
  $('wawasan-total-ket').textContent = jumlahTrx > 0
    ? 'dari ' + jumlahTrx + ' transaksi'
    : 'belum ada pengeluaran';
  $('wawasan-rata').textContent = fmtRupiah.format(Math.round(rata));
  $('wawasan-rata-ket').textContent = 'dari ' + berjalan + ' hari berjalan';
  $('wawasan-proyeksi').textContent = fmtRupiah.format(proyeksi);
  $('wawasan-proyeksi-ket').textContent = totalKeluar > 0
    ? 'jika ritme ' + fmtRupiah.format(Math.round(rata)) + '/hari bertahan'
    : 'menunggu catatan pertama';
  $('wawasan-kategori').textContent = kategoriTop || '—';
  $('wawasan-kategori-ket').textContent = kategoriTop
    ? fmtRupiah.format(nilaiTop) + ' · ' + Math.round(nilaiTop / totalKeluar * 100) + '% pengeluaran'
    : 'belum ada pengeluaran';

  const anchor = berjalan > 0 ? (periode === kunciKini ? kini.getDate() : jumlahHari) : jumlahHari;
  const mulai = Math.max(1, anchor - 13);
  const hariList: Array<{ kunci: string; hari: number; nilai: number }> = [];
  let nilaiMaks = 0;
  for (let h = mulai; h <= anchor; h++) {
    const k = periode + '-' + String(h).padStart(2, '0');
    const nilai = perHari[k] || 0;
    if (nilai > nilaiMaks) nilaiMaks = nilai;
    hariList.push({ kunci: k, hari: h, nilai: nilai });
  }
  body.innerHTML = '';
  hariList.forEach(function (item) {
    const bar = document.createElement('span');
    const tinggi = item.nilai > 0 && nilaiMaks > 0
      ? Math.max(6, Math.round(item.nilai / nilaiMaks * 100))
      : 0;
    bar.style.setProperty('--h', tinggi + '%');
    bar.className = item.nilai > 0 ? 'isi' : '';
    if (item.kunci === hariIni) bar.classList.add('kini');
    bar.title = fmtPendekTanggal.format(new Date(item.kunci + 'T00:00:00')) + ' · ' +
      fmtRupiah.format(item.nilai);
    body.appendChild(bar);
  });
  const tanggalAwal = new Date(periode + '-' + String(mulai).padStart(2, '0') + 'T00:00:00');
  const tanggalAkhir = new Date(periode + '-' + String(anchor).padStart(2, '0') + 'T00:00:00');
  $('wawasan-awal').textContent = fmtPendekTanggal.format(tanggalAwal);
  $('wawasan-akhir').textContent = fmtPendekTanggal.format(tanggalAkhir);
  body.setAttribute('aria-label', 'Pengeluaran harian ' + fmtPendekTanggal.format(tanggalAwal) +
    ' sampai ' + fmtPendekTanggal.format(tanggalAkhir) + ': total ' + fmtRupiah.format(totalKeluar) + '.');
}

/* ---------- Tren enam bulan ---------- */
export function renderTren(): void {
  const body = $('tren-body');
  const kini = new Date();
  const bulanKeys: string[] = [];
  for (let i = 5; i >= 0; i--) {
    const dd = new Date(kini.getFullYear(), kini.getMonth() - i, 1);
    bulanKeys.push(kunciBulan(dd));
  }
  const dataBulan = bulanKeys.map(function (k) {
    let m = 0, kk = 0;
    data.transaksi.forEach(function (t) {
      if (t.tanggal.slice(0, 7) === k) {
        if (t.jenis === 'masuk') m += t.jumlah;
        else if (t.jenis === 'keluar') kk += t.jumlah;
      }
    });
    return { k: k, masuk: m, keluar: kk };
  });
  const maxT = Math.max.apply(null, dataBulan.map(function (x) { return Math.max(x.masuk, x.keluar); }).concat([1]));
  const fmtS = new Intl.DateTimeFormat('id-ID', { month: 'short' });
  body.innerHTML = '';
  if (maxT === 1) {
    body.innerHTML = '';
    const kos = document.createElement('p');
    kos.className = 'muted';
    kos.textContent = 'Belum ada data enam bulan terakhir untuk dibandingkan.';
    body.appendChild(kos);
    return;
  }
  dataBulan.forEach(function (b, i) {
    const grup = document.createElement('div');
    grup.className = 'tren-grup' + (i === 5 ? ' kini' : '');
    grup.setAttribute('role', 'img');
    grup.setAttribute('aria-label', fmtBulan.format(new Date(b.k + '-01T00:00:00')) +
      ': masuk ' + fmtRupiah.format(b.masuk) + ', keluar ' + fmtRupiah.format(b.keluar));
    grup.title = 'Masuk ' + fmtRupiah.format(b.masuk) + ', keluar ' + fmtRupiah.format(b.keluar);
    const pasang = document.createElement('div');
    pasang.className = 'tren-pasang';
    const bm = document.createElement('div');
    bm.className = 'tren-batang masuk';
    const bk = document.createElement('div');
    bk.className = 'tren-batang keluar';
    pasang.appendChild(bm);
    pasang.appendChild(bk);
    const lab = document.createElement('span');
    lab.className = 'tren-label' + (i === 5 ? ' kini' : '');
    lab.textContent = fmtS.format(new Date(b.k + '-01T00:00:00'));
    grup.appendChild(pasang);
    grup.appendChild(lab);
    body.appendChild(grup);
    const hM = Math.round(b.masuk / maxT * 100);
    const hK = Math.round(b.keluar / maxT * 100);
    if (motionMinimal()) {
      bm.style.blockSize = hM + '%';
      bk.style.blockSize = hK + '%';
    } else {
      (function (elM: HTMLElement, elK: HTMLElement, hhM: number, hhK: number, tunda: number) {
        requestAnimationFrame(function () {
          setTimeout(function () {
            elM.style.blockSize = hhM + '%';
            elK.style.blockSize = hhK + '%';
          }, tunda);
        });
      })(bm, bk, hM, hK, i * 70);
    }
  });
}
