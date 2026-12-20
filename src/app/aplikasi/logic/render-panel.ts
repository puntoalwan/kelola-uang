/* Render panel: tabel buku transaksi + kategori pengeluaran */

import { data, BATAS_BARIS } from './state';
import { $, buat, esc, fmtRupiah, fmtBulat, fmtTanggal, fmtTanggalHarian, fmtBulan, kunciBulan, urutTerbaru } from './util';
import { bacaFilter, terapkanFilter } from './render-ringkasan';
import { bukaForm } from './dialog';

/* ---------- Tabel buku besar ---------- */
export function renderTabel(): void {
  const tbody = $('tabel-body');
  const list = terapkanFilter(data.transaksi).sort(urutTerbaru);

  const grup: Record<string, typeof data.transaksi> = {};
  const urutan: string[] = [];
  list.forEach(function (t) {
    if (!grup[t.tanggal]) { grup[t.tanggal] = []; urutan.push(t.tanggal); }
    grup[t.tanggal].push(t);
  });
  urutan.sort(function (a, b) { return b.localeCompare(a); });

  const batas = Math.min(data.barisTampil, list.length);
  let ditampilkan = 0;
  const html: string[] = [];
  const idTampil: string[] = [];

  urutan.forEach(function (tanggal) {
    if (ditampilkan >= batas) return;
    let neto = 0;
    grup[tanggal].forEach(function (t) {
      if (t.jenis === 'transfer') return;
      neto += t.jenis === 'masuk' ? t.jumlah : -t.jumlah;
    });

    html.push(
      '<tr class="hari"><th colspan="7" scope="rowgroup">' +
      esc(fmtTanggalHarian.format(new Date(tanggal + 'T00:00:00')) + ' · neto hari ini: ') +
      '<span class="neto ' + (neto >= 0 ? 'masuk' : 'keluar') + '">' +
      esc((neto >= 0 ? '+' : '−') + fmtRupiah.format(Math.abs(neto))) +
      '</span></th></tr>'
    );

    grup[tanggal].forEach(function (t) {
      if (ditampilkan >= batas) return;
      ditampilkan++;
      const transfer = t.jenis === 'transfer';
      const masuk = t.jenis === 'masuk';
      const ket = esc(t.keterangan);
      const id = esc(t.id);
      const akun = transfer
        ? esc((t.dari || 'Tunai') + ' → ' + (t.ke || 'Bank'))
        : esc(t.akun || 'Tunai');
      const jenisTeks = transfer ? 'Transfer' : masuk ? 'Masuk' : 'Keluar';
      const kelasJumlah = transfer ? 'pindah' : masuk ? 'masuk' : 'keluar';
      const tandaJumlah = transfer ? '' : masuk ? '+' : '−';
      const dipilih = data.dipilih.indexOf(t.id) !== -1;
      const kelasBaris: string[] = [];
      if (t.id === data.barisBaruId) kelasBaris.push('is-new');
      if (dipilih) kelasBaris.push('dipilih');
      idTampil.push(t.id);

      html.push(
        '<tr' + (kelasBaris.length ? ' class="' + kelasBaris.join(' ') + '"' : '') + '>' +
        '<th scope="row"><label class="pilih-baris">' +
        '<input type="checkbox" class="pilih-catatan" data-pilih="' + id + '"' + (dipilih ? ' checked' : '') +
        ' aria-label="Pilih transaksi: ' + ket + '">' +
        '<span>' + ket + '</span></label></th>' +
        '<td>' + esc(fmtTanggal.format(new Date(t.tanggal + 'T00:00:00'))) + '</td>' +
        '<td><span class="badge ' + (transfer ? 'transfer' : masuk ? 'masuk' : 'keluar') + '">' + esc(t.kategori) + '</span></td>' +
        '<td>' + akun + '</td>' +
        '<td>' + jenisTeks + '</td>' +
        '<td class="amount ' + kelasJumlah + '">' + tandaJumlah + esc(fmtRupiah.format(t.jumlah)) + '</td>' +
        '<td><div class="row-actions">' +
        '<button type="button" class="btn-ghost btn-aksi" data-aksi="salin" data-id="' + id + '" aria-label="Salin transaksi: ' + ket + '">Salin</button>' +
        '<button type="button" class="btn-ghost btn-aksi" data-aksi="ubah" data-id="' + id + '" aria-label="Ubah transaksi: ' + ket + '">Ubah</button>' +
        '<button type="button" class="btn-ghost btn-aksi btn-danger" data-aksi="hapus" data-id="' + id + '" aria-label="Hapus transaksi: ' + ket + '">Hapus</button>' +
        '</div></td>' +
        '</tr>'
      );
    });
  });
  tbody.innerHTML = html.join('');
  data.barisBaruId = null;
  data.dipilih = data.dipilih.filter(function (id) { return idTampil.indexOf(id) !== -1; });

  const info = $('tabel-info');
  const more = $('tabel-more');
  if (list.length > 0) {
    info.hidden = false;
    info.textContent = 'Menampilkan ' + fmtBulat.format(ditampilkan) + ' dari ' + fmtBulat.format(list.length) + ' transaksi';
    more.hidden = list.length <= ditampilkan;
    $('btn-muat-lagi').textContent = 'Tampilkan ' + fmtBulat.format(Math.min(BATAS_BARIS, list.length - ditampilkan)) + ' baris lagi';
  } else {
    info.hidden = true;
    more.hidden = true;
  }

  const kosong = $('tabel-kosong');
  kosong.hidden = list.length > 0;
  kosong.textContent = '';
  if (list.length === 0) {
    kosong.appendChild(document.createTextNode(
      data.transaksi.length > 0
        ? 'Tidak ada catatan yang cocok dengan filter ini.'
        : 'Bukunya masih kosong. Mulai dari satu catatan hari ini.'
    ));
    if (data.transaksi.length === 0) {
      const tombol = buat('button', 'btn-stamp empty-aksi', 'Catat Transaksi Pertama');
      tombol.type = 'button';
      tombol.addEventListener('click', function () { bukaForm(null); });
      kosong.appendChild(tombol);
    }
  }
  perbaruiPilihBar();
}

/* Sinkronkan centang baris, status pilih, dan tombol hapus massal dengan data.dipilih. */
export function perbaruiPilihBar(): void {
  const semua = document.getElementById('pilih-semua') as HTMLInputElement | null;
  const info = document.getElementById('pilih-info');
  const hapus = document.getElementById('btn-hapus-terpilih') as HTMLButtonElement | null;
  const batal = document.getElementById('btn-batal-pilih');
  if (!semua || !info || !hapus || !batal) return;
  const kotak = document.querySelectorAll<HTMLInputElement>('#tabel-body .pilih-catatan');
  let terpilih = 0;
  kotak.forEach(function (k) {
    const id = k.getAttribute('data-pilih') || '';
    const aktif = data.dipilih.indexOf(id) !== -1;
    k.checked = aktif;
    const baris = k.closest('tr');
    if (baris) baris.classList.toggle('dipilih', aktif);
    if (aktif) terpilih++;
  });
  const total = kotak.length;
  semua.disabled = total === 0;
  semua.checked = total > 0 && terpilih === total;
  semua.indeterminate = terpilih > 0 && terpilih < total;
  if (total === 0) info.textContent = 'Tidak ada catatan untuk dipilih';
  else if (terpilih === 0) info.textContent = 'Belum ada catatan dipilih';
  else info.textContent = terpilih + ' catatan dipilih';
  hapus.disabled = terpilih === 0;
  batal.hidden = terpilih === 0;
}

/* ---------- Ringkasan anggaran bulan terpilih ---------- */
function renderRingkasAnggaran(): void {
  const el = document.getElementById('anggaran-ringkas');
  if (!el) return;
  const f = bacaFilter();
  const kunciKini = kunciBulan(new Date());
  const periode = f.bulan === 'semua' ? kunciKini : f.bulan;
  const awal = new Date(periode + '-01T00:00:00');
  const kategori = Object.keys(data.anggaran).filter(function (k) { return data.anggaran[k] > 0; });
  if (!kategori.length) {
    el.hidden = true;
    el.innerHTML = '';
    return;
  }
  const total = kategori.reduce(function (a, k) { return a + data.anggaran[k]; }, 0);
  const terpakaiKat: Record<string, number> = {};
  data.transaksi.forEach(function (t) {
    if (t.jenis === 'keluar' && t.tanggal.slice(0, 7) === periode) {
      terpakaiKat[t.kategori] = (terpakaiKat[t.kategori] || 0) + t.jumlah;
    }
  });
  let pakai = 0;
  let lewat = 0;
  let aman = 0;
  kategori.forEach(function (k) {
    const v = terpakaiKat[k] || 0;
    pakai += v;
    if (v > data.anggaran[k]) lewat++;
    else aman++;
  });
  const sisa = total - pakai;
  const pct = total > 0 ? Math.min(100, Math.round(pakai / total * 100)) : 0;

  el.hidden = false;
  el.innerHTML = '';
  el.appendChild(buat('p', 'ringkas-periode', 'Anggaran ' + fmtBulan.format(awal)));

  const grid = buat('div', 'ringkas-sel-grid');
  const sel = function (label: string, nilai: string, kelas?: string): void {
    const kotak = buat('div', 'ringkas-sel');
    kotak.appendChild(buat('span', 'ringkas-label', label));
    kotak.appendChild(buat('strong', 'ringkas-nilai' + (kelas ? ' ' + kelas : ''), nilai));
    grid.appendChild(kotak);
  };
  sel('Total anggaran', fmtRupiah.format(total));
  sel('Terpakai', fmtRupiah.format(pakai) + ' · ' + pct + '%', pakai > total ? 'lewat' : undefined);
  if (sisa >= 0) sel('Sisa', fmtRupiah.format(sisa), 'sisa');
  else sel('Lewat', fmtRupiah.format(Math.abs(sisa)), 'lewat');
  el.appendChild(grid);

  const bar = buat('div', 'ringkas-bar');
  const isi = buat('span');
  isi.style.setProperty('--w', pct + '%');
  if (pakai > total) isi.className = 'lewat';
  bar.appendChild(isi);
  bar.setAttribute('aria-hidden', 'true');
  el.appendChild(bar);

  el.appendChild(buat(
    'p',
    'ringkas-ket' + (lewat > 0 ? ' lewat' : ''),
    lewat > 0
      ? lewat + ' kategori lewat anggaran · ' + aman + ' masih aman'
      : aman + ' kategori masih di dalam anggaran'
  ));
}

/* ---------- Kategori: titik-titik penghubung (motif buku) ---------- */
export function renderKategori(): void {
  const ul = $('daftar-kategori');
  renderRingkasAnggaran();
  const f = bacaFilter();
  const sumber = data.transaksi.filter(function (t) {
    return t.jenis === 'keluar' && (f.bulan === 'semua' || t.tanggal.slice(0, 7) === f.bulan);
  });
  const total: Record<string, number> = {};
  let grand = 0;
  sumber.forEach(function (t) {
    total[t.kategori] = (total[t.kategori] || 0) + t.jumlah;
    grand += t.jumlah;
  });
  const keys = Object.keys(total).sort(function (a, b) { return total[b] - total[a]; });
  ul.innerHTML = '';
  keys.forEach(function (k) {
    const li = document.createElement('li');
    const head = document.createElement('div');
    head.className = 'cat-head';
    const nama = document.createElement('span');
    nama.textContent = k;
    const dots = document.createElement('span');
    dots.className = 'dots';
    dots.setAttribute('aria-hidden', 'true');
    const num = document.createElement('span');
    num.className = 'num';
    const ang = data.anggaran[k];
    const persen = Math.round(total[k] / grand * 100);
    const fill = document.createElement('span');
    const bar = document.createElement('div');
    bar.className = 'cat-bar';
    bar.setAttribute('aria-hidden', 'true');
    if (ang) {
      const lewat = total[k] > ang;
      num.textContent = fmtRupiah.format(total[k]) + ' / ' + fmtRupiah.format(ang);
      if (lewat) num.classList.add('lewat');
      fill.style.setProperty('--w', Math.min(100, Math.round(total[k] / ang * 100)) + '%');
      if (lewat) fill.classList.add('lewat');
      const sisa = document.createElement('p');
      sisa.className = 'cat-sisa' + (lewat ? ' lewat' : '');
      sisa.textContent = lewat
        ? 'Lewat anggaran ' + fmtRupiah.format(total[k] - ang)
        : 'Sisa ' + fmtRupiah.format(ang - total[k]);
      head.appendChild(nama); head.appendChild(dots); head.appendChild(num);
      bar.appendChild(fill);
      li.appendChild(head); li.appendChild(bar); li.appendChild(sisa);
    } else {
      num.textContent = fmtRupiah.format(total[k]) + ' (' + persen + '% dari total)';
      fill.style.setProperty('--w', persen + '%');
      head.appendChild(nama); head.appendChild(dots); head.appendChild(num);
      bar.appendChild(fill);
      li.appendChild(head); li.appendChild(bar);
    }
    ul.appendChild(li);
  });
  $('kategori-kosong').hidden = keys.length > 0;
  $('btn-anggaran').hidden = keys.length === 0;
}
