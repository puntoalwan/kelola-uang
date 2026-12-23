/* Dialog-dialog: transaksi, hapus, tujuan, setor, aset, utang (isi + buka) */

import { KATEGORI_MASUK, KATEGORI_KELUAR, type Transaksi, type Tujuan, type Aset, type Utang } from './tipe';
import { data } from './state';
import { $, fmtRupiah, fmtTanggal, syncAria } from './util';

/* ---------- Form: kategori dinamis ---------- */
function kategoriUntuk(jenis: 'masuk' | 'keluar'): string[] {
  return jenis === 'masuk' ? KATEGORI_MASUK : KATEGORI_KELUAR;
}

export function isiKategori(jenis: 'masuk' | 'keluar', terpilih?: string | null): void {
  const datalist = $<HTMLDataListElement>('opsi-kategori');
  datalist.innerHTML = '';
  const daftar = kategoriUntuk(jenis).slice();
  data.transaksi.forEach(function (t) {
    if (t.jenis === jenis && daftar.indexOf(t.kategori) === -1) daftar.push(t.kategori);
  });
  daftar.forEach(function (k) {
    const opt = document.createElement('option');
    opt.value = k;
    datalist.appendChild(opt);
  });
  if (terpilih) $<HTMLInputElement>('f-kategori').value = terpilih;
}

/* Satu sumber kebenaran tampilan isian saat jenis berganti. */
export function perbaruiJenis(jenis: string, terpilih?: string | null): void {
  const transfer = jenis === 'transfer';
  $('field-akun').hidden = transfer;
  $('field-transfer').hidden = !transfer;
  $('field-kategori').hidden = transfer;
  const kat = $<HTMLInputElement>('f-kategori');
  if (transfer) {
    kat.value = 'Transfer';
  } else if (jenis === 'masuk' || jenis === 'keluar') {
    if (terpilih) kat.value = terpilih;
    else if (kat.value === 'Transfer') kat.value = '';
    isiKategori(jenis);
  }
  $<HTMLSelectElement>('f-ke').setCustomValidity('');
}

/* ---------- Dialog tambah/ubah/salin transaksi ---------- */
export function bukaForm(t: Transaksi | null, salin?: boolean): void {
  data.editId = t && !salin ? t.id : null;
  const jenis = t ? t.jenis : 'keluar';
  const radio = document.querySelector<HTMLInputElement>('#form-transaksi input[name="jenis"][value="' + jenis + '"]');
  if (radio) radio.checked = true;
  $<HTMLSelectElement>('f-akun').value = t && t.akun ? t.akun : 'Tunai';
  $<HTMLSelectElement>('f-dari').value = t && t.dari ? t.dari : 'Tunai';
  $<HTMLSelectElement>('f-ke').value = t && t.ke ? t.ke : 'Bank';
  perbaruiJenis(jenis, t ? t.kategori : null);
  $<HTMLInputElement>('f-jumlah').value = t ? String(t.jumlah) : '';
  $<HTMLInputElement>('f-keterangan').value = t ? t.keterangan : '';
  $<HTMLInputElement>('f-tanggal').value = t && !salin ? t.tanggal : new Date().toISOString().slice(0, 10);
  $('judul-form').textContent = salin ? 'Salin Transaksi' : t ? 'Ubah Transaksi' : 'Catat Transaksi';
  $('desk-form').textContent = salin
    ? 'Periksa detailnya lalu simpan sebagai catatan baru.'
    : t ? 'Perbarui detail transaksi ini.' : 'Isi detail uang yang masuk atau keluar.';
  $('btn-simpan').textContent = salin || !t ? 'Simpan Transaksi' : 'Simpan Perubahan';
  ['f-jumlah', 'f-keterangan', 'f-tanggal'].forEach(function (id) { syncAria($(id)); });
  /* Form dibuka bersih: sisa status suara dari pemakaian sebelumnya dibuang. */
  const tombolSuara = document.getElementById('btn-suara');
  if (tombolSuara) tombolSuara.setAttribute('aria-pressed', 'false');
  const labelSuara = document.getElementById('btn-suara-label');
  if (labelSuara) labelSuara.textContent = 'Catat dengan suara';
  const statusSuara = document.getElementById('suara-status');
  if (statusSuara) {
    statusSuara.textContent = '';
    statusSuara.classList.remove('suara-status--galat');
  }
  $<HTMLDialogElement>('dialog-form').showModal();
  $('f-jumlah').focus();
}

/* ---------- Dialog hapus transaksi (satu atau beberapa catatan) ---------- */
export function bukaHapus(t: Transaksi): void {
  bukaHapusBanyak([t.id]);
}

export function bukaHapusBanyak(ids: string[]): void {
  const unik: string[] = [];
  ids.forEach(function (id) {
    if (unik.indexOf(id) === -1) unik.push(id);
  });
  const daftar = data.transaksi.filter(function (t) { return unik.indexOf(t.id) !== -1; });
  if (!daftar.length) return;
  data.hapusIds = daftar.map(function (t) { return t.id; });
  const judul = $('judul-hapus');
  const detail = $('hapus-detail');
  if (daftar.length === 1) {
    const t = daftar[0];
    judul.textContent = 'Hapus transaksi ini?';
    detail.textContent = '"' + t.keterangan + '" (' + fmtRupiah.format(t.jumlah) + ', ' +
      fmtTanggal.format(new Date(t.tanggal + 'T00:00:00')) + ') akan dihapus permanen.';
  } else {
    judul.textContent = 'Hapus ' + daftar.length + ' catatan?';
    const contoh = daftar.slice(0, 3).map(function (t) {
      return '"' + t.keterangan + '" (' + fmtRupiah.format(t.jumlah) + ')';
    }).join(', ');
    const sisa = daftar.length > 3 ? ', dan ' + (daftar.length - 3) + ' catatan lain' : '';
    detail.textContent = contoh + sisa + ' akan dihapus permanen.';
  }
  $<HTMLDialogElement>('dialog-hapus').showModal();
}

/* ---------- Dialog tujuan ---------- */
export function bukaDialogTujuan(id?: string | null): void {
  data.ubahTujuanId = id || null;
  const g = data.ubahTujuanId ? data.daftarTujuan.filter(function (x) { return x.id === data.ubahTujuanId; })[0] : undefined;
  $('judul-dialog-tujuan').textContent = g ? 'Ubah Tujuan' : 'Tujuan Baru';
  $<HTMLInputElement>('g-nama').value = g ? g.nama : '';
  $<HTMLInputElement>('g-target').value = g ? String(g.target) : '';
  $<HTMLInputElement>('g-terkumpul').value = g && g.terkumpul ? String(g.terkumpul) : '';
  $<HTMLInputElement>('g-tenggat').value = g && g.tenggat ? g.tenggat : '';
  $('btn-tujuan-hapus').hidden = !g;
  ['g-nama', 'g-target', 'g-terkumpul', 'g-tenggat'].forEach(function (k) {
    const el = $<HTMLInputElement>(k);
    el.setCustomValidity('');
    syncAria(el);
  });
  $<HTMLDialogElement>('dialog-tujuan').showModal();
  $('g-nama').focus();
}

export function bukaDialogSetor(id: string): void {
  data.setorTujuanId = id;
  const g = data.daftarTujuan.filter(function (x) { return x.id === id; })[0];
  $('ket-dialog-setor').textContent = g
    ? 'Menyetor ke "' + g.nama + '". Terkumpul sekarang ' + fmtRupiah.format(Number(g.terkumpul) || 0) + '.'
    : '';
  const jumlah = $<HTMLInputElement>('s-jumlah');
  jumlah.value = '';
  jumlah.setCustomValidity('');
  syncAria(jumlah);
  $<HTMLDialogElement>('dialog-setor').showModal();
  jumlah.focus();
}

/* ---------- Dialog aset ---------- */
export function bukaDialogAset(id?: string | null): void {
  data.ubahAsetId = id || null;
  const x = data.ubahAsetId ? data.daftarAset.filter(function (a) { return a.id === data.ubahAsetId; })[0] : undefined;
  $('judul-dialog-aset').textContent = x ? 'Ubah Aset' : 'Aset Baru';
  $<HTMLInputElement>('a-nama').value = x ? x.nama : '';
  $<HTMLSelectElement>('a-jenis').value = x ? x.jenis : 'Kas & tabungan';
  $<HTMLInputElement>('a-nilai').value = x ? String(x.nilai) : '';
  $('btn-aset-hapus').hidden = !x;
  ['a-nama', 'a-nilai'].forEach(function (k) {
    const el = $<HTMLInputElement>(k);
    el.setCustomValidity('');
    syncAria(el);
  });
  $<HTMLDialogElement>('dialog-aset').showModal();
  $('a-nama').focus();
}

/* ---------- Dialog utang ---------- */
export function bukaDialogUtang(id?: string | null): void {
  data.ubahUtangId = id || null;
  const x = data.ubahUtangId ? data.daftarUtang.filter(function (a) { return a.id === data.ubahUtangId; })[0] : undefined;
  $('judul-dialog-utang').textContent = x ? 'Ubah Utang' : 'Utang Baru';
  $<HTMLInputElement>('h-nama').value = x ? x.nama : '';
  $<HTMLInputElement>('h-sisa').value = x ? String(x.sisa) : '';
  $<HTMLInputElement>('h-cicilan').value = x && x.cicilan ? String(x.cicilan) : '';
  $('btn-utang-hapus').hidden = !x;
  ['h-nama', 'h-sisa', 'h-cicilan'].forEach(function (k) {
    const el = $<HTMLInputElement>(k);
    el.setCustomValidity('');
    syncAria(el);
  });
  $<HTMLDialogElement>('dialog-utang').showModal();
  $('h-nama').focus();
}

export type { Transaksi, Tujuan, Aset, Utang };
