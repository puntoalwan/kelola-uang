/* Render keuangan: tujuan, kekayaan bersih, skor kesehatan, ringkasan tujuan */

import { data, totalAset, totalUtang, cicilanPerBulan, kasTabungan, jumlahBulan, rataKeluar, sisaBulan } from './state';
import { $, buat, fmtRupiah, fmtTanggal, kunciBulan } from './util';
import type { BagianKesehatan } from './tipe';

/* ---------- Tujuan ---------- */
function renderRingkasTujuan(): void {
  const el = document.getElementById('tujuan-ringkas');
  if (!el) return;
  if (!data.daftarTujuan.length) {
    el.hidden = true;
    el.innerHTML = '';
    return;
  }
  let target = 0;
  let kumpul = 0;
  let selesai = 0;
  data.daftarTujuan.forEach(function (g) {
    const t = Math.max(0, Number(g.target) || 0);
    const k = Math.max(0, Number(g.terkumpul) || 0);
    target += t;
    kumpul += k;
    if (t > 0 && k >= t) selesai++;
  });
  const pct = target > 0 ? Math.min(100, Math.round(kumpul / target * 100)) : 0;
  el.hidden = false;
  el.innerHTML = '';
  const kepala = buat('div', 'ringkas-kepala');
  const info = buat('p', 'ringkas-judul');
  info.appendChild(document.createTextNode('Terkumpul '));
  info.appendChild(buat('strong', null, fmtRupiah.format(kumpul)));
  info.appendChild(document.createTextNode(' dari target ' + fmtRupiah.format(target)));
  kepala.appendChild(info);
  kepala.appendChild(buat('span', 'ringkas-persen', pct + '%'));
  el.appendChild(kepala);
  const bar = buat('div', 'ringkas-bar');
  const isi = buat('span');
  isi.style.setProperty('--w', pct + '%');
  bar.appendChild(isi);
  bar.setAttribute('aria-hidden', 'true');
  el.appendChild(bar);
  el.appendChild(buat(
    'p',
    'ringkas-ket',
    selesai + ' dari ' + data.daftarTujuan.length + ' tujuan tercapai · sisa ' +
      fmtRupiah.format(Math.max(0, target - kumpul))
  ));
}

export function renderTujuan(): void {
  renderRingkasTujuan();
  const ul = $('daftar-tujuan');
  ul.innerHTML = '';
  $('tujuan-kosong').hidden = data.daftarTujuan.length > 0;
  data.daftarTujuan.forEach(function (g) {
    const target = Math.max(0, Number(g.target) || 0);
    const kumpul = Math.max(0, Number(g.terkumpul) || 0);
    const pct = target > 0 ? Math.min(100, Math.round(kumpul / target * 100)) : 0;
    const sisa = Math.max(0, target - kumpul);
    const bln = sisaBulan(g.tenggat);

    const li = buat('li', 'tujuan-kartu');
    const atas = buat('div', 'tujuan-atas');
    atas.appendChild(buat('h3', null, g.nama || 'Tanpa nama'));
    atas.appendChild(buat('span', 'num', pct + '%'));
    li.appendChild(atas);

    const track = buat('div', 'bar-track');
    const isi = buat('span');
    isi.style.setProperty('--w', pct + '%');
    track.appendChild(isi);
    track.setAttribute('aria-hidden', 'true');
    li.appendChild(track);

    let meta = fmtRupiah.format(kumpul) + ' dari ' + fmtRupiah.format(target);
    if (g.tenggat) meta += ' · selesai ' + fmtTanggal.format(new Date(g.tenggat + 'T00:00:00'));
    li.appendChild(buat('p', 'tujuan-meta', meta));

    if (sisa === 0) {
      li.appendChild(buat('p', 'tujuan-saran', 'Tercapai. Waktunya memasang tujuan berikutnya.'));
    } else if (bln > 0) {
      li.appendChild(buat('p', 'tujuan-saran', 'Perlu ' + fmtRupiah.format(Math.ceil(sisa / bln)) + ' per bulan untuk selesai tepat waktu.'));
    } else {
      li.appendChild(buat('p', 'tujuan-saran', 'Sisa ' + fmtRupiah.format(sisa) + '. Pasang tanggal selesai agar tahu setoran bulanannya.'));
    }

    const aksi = buat('div', 'tujuan-aksi');
    const bSetor = buat('button', 'btn-kecil', '+ Setor');
    bSetor.type = 'button'; bSetor.dataset.aksi = 'setor'; bSetor.dataset.id = g.id;
    const bUbah = buat('button', 'btn-kecil', 'Ubah');
    bUbah.type = 'button'; bUbah.dataset.aksi = 'ubah'; bUbah.dataset.id = g.id;
    aksi.appendChild(bSetor); aksi.appendChild(bUbah);
    li.appendChild(aksi);
    ul.appendChild(li);
  });
}

/* ---------- Kekayaan bersih ---------- */
export function renderKekayaan(): void {
  const aset = totalAset(), utang = totalUtang(), bersih = aset - utang;
  $('networth-angka').textContent = fmtRupiah.format(bersih);
  $('networth-ket').textContent = 'Aset ' + fmtRupiah.format(aset) + ' dikurangi utang ' + fmtRupiah.format(utang) + '.';
  const rasio = aset > 0 ? Math.min(100, Math.round(utang / aset * 100)) : (utang > 0 ? 100 : 0);
  $('networth-bar').style.setProperty('--w', rasio + '%');
  $('networth-rasio-ket').textContent = aset > 0 || utang > 0
    ? 'Utang sebesar ' + rasio + '% dari aset. ' + (rasio <= 30
        ? 'Rendah, masih lapang.'
        : rasio <= 50
          ? 'Masih terkendali, jangan bertambah.'
          : rasio <= 80
            ? 'Cukup tinggi. Arahkan sisa uang ke pelunasan.'
            : 'Tinggi. Prioritaskan melunasi sebelum menambah cicilan baru.')
    : 'Belum ada data aset atau utang.';

  const ulAset = $('daftar-aset');
  ulAset.innerHTML = '';
  data.daftarAset.forEach(function (x) {
    const li = buat('li');
    const info = buat('span');
    info.appendChild(buat('span', 'nama', x.nama));
    info.appendChild(buat('span', 'jenis', ' · ' + (x.jenis || 'Lainnya')));
    li.appendChild(info);
    li.appendChild(buat('span', 'num', fmtRupiah.format(Number(x.nilai) || 0)));
    const b = buat('button', 'ubah', 'Ubah');
    b.type = 'button'; b.dataset.aset = x.id;
    li.appendChild(b);
    ulAset.appendChild(li);
  });
  $('aset-kosong').hidden = data.daftarAset.length > 0;
  $('total-aset').textContent = fmtRupiah.format(aset);

  const ulUtang = $('daftar-utang');
  ulUtang.innerHTML = '';
  data.daftarUtang.forEach(function (x) {
    const li = buat('li');
    const info = buat('span');
    info.appendChild(buat('span', 'nama', x.nama));
    info.appendChild(buat('span', 'jenis', ' · cicilan ' + fmtRupiah.format(Number(x.cicilan) || 0)));
    li.appendChild(info);
    li.appendChild(buat('span', 'num', fmtRupiah.format(Number(x.sisa) || 0)));
    const b = buat('button', 'ubah', 'Ubah');
    b.type = 'button'; b.dataset.utang = x.id;
    li.appendChild(b);
    ulUtang.appendChild(li);
  });
  $('utang-kosong').hidden = data.daftarUtang.length > 0;
  $('total-utang').textContent = fmtRupiah.format(utang);
  $('cicilan-ket').textContent = 'Cicilan per bulan ' + fmtRupiah.format(cicilanPerBulan()) + '.';
}

/* ---------- Skor kesehatan finansial ---------- */
function tingkatSkor(nilai: number, maks: number): 'baik' | 'sedang' | 'buruk' {
  const r = maks > 0 ? nilai / maks : 0;
  return r >= 0.75 ? 'baik' : r >= 0.4 ? 'sedang' : 'buruk';
}

function hitungKesehatan(): {
  skor: number; bagian: BagianKesehatan[]; keluarRata: number; kas: number;
  rasioCicilan: number; sisaRasio: number; patuh: number; totalAnggaran: number;
} {
  const keluarRata = rataKeluar(3);
  const kas = kasTabungan();
  const kunci = kunciBulan(new Date());
  const masukBulan = jumlahBulan(kunci, 'masuk');
  const keluarBulan = jumlahBulan(kunci, 'keluar');
  const cicilan = cicilanPerBulan();
  const bagian: BagianKesehatan[] = [];

  const bulanDarurat = keluarRata > 0 ? kas / keluarRata : 0;
  const p1 = Math.round(25 * Math.min(1, bulanDarurat / 6));
  bagian.push({
    nama: 'Dana darurat',
    nilai: p1, maks: 25,
    ket: keluarRata > 0
      ? bulanDarurat.toFixed(1) + ' / 6 bln ideal'
      : 'Belum ada pengeluaran'
  });

  const rasioCicilan = masukBulan > 0 ? cicilan / masukBulan : 0;
  const p2 = masukBulan > 0
    ? (rasioCicilan <= 0.15 ? 25 : rasioCicilan <= 0.3 ? 18 : rasioCicilan <= 0.45 ? 10 : 3)
    : (cicilan > 0 ? 0 : 12);
  bagian.push({
    nama: 'Beban cicilan',
    nilai: p2, maks: 25,
    ket: masukBulan > 0
      ? Math.round(rasioCicilan * 100) + '% dari pemasukan'
      : (cicilan > 0 ? 'Cicilan ada, pemasukan belum tercatat' : 'Belum ada cicilan')
  });

  const sisaRasio = masukBulan > 0 ? (masukBulan - keluarBulan) / masukBulan : 0;
  const p3 = masukBulan > 0
    ? (sisaRasio >= 0.2 ? 25 : sisaRasio >= 0.1 ? 18 : sisaRasio >= 0 ? 10 : 3)
    : 0;
  bagian.push({
    nama: 'Sisa uang bulan ini',
    nilai: p3, maks: 25,
    ket: masukBulan > 0
      ? fmtRupiah.format(Math.max(0, masukBulan - keluarBulan)) + ' (' + Math.round(sisaRasio * 100) + '%)'
      : 'Pemasukan bulan ini belum tercatat'
  });

  const kategoriBeranggaran = Object.keys(data.anggaran).filter(function (k) { return data.anggaran[k] > 0; });
  let patuh = 0;
  if (kategoriBeranggaran.length) {
    const total: Record<string, number> = {};
    data.transaksi.forEach(function (t) {
      if (t.jenis === 'keluar' && t.tanggal.slice(0, 7) === kunci) total[t.kategori] = (total[t.kategori] || 0) + t.jumlah;
    });
    kategoriBeranggaran.forEach(function (k) { if ((total[k] || 0) <= data.anggaran[k]) patuh++; });
  }
  const p4 = kategoriBeranggaran.length ? Math.round(25 * patuh / kategoriBeranggaran.length) : 12;
  bagian.push({
    nama: 'Disiplin anggaran',
    nilai: p4, maks: 25,
    ket: kategoriBeranggaran.length
      ? patuh + ' dari ' + kategoriBeranggaran.length + ' kategori di dalam anggaran'
      : 'Belum ada anggaran'
  });

  const skor = bagian.reduce(function (a, b) { return a + b.nilai; }, 0);
  return { skor: skor, bagian: bagian, keluarRata: keluarRata, kas: kas, rasioCicilan: rasioCicilan, sisaRasio: sisaRasio, patuh: patuh, totalAnggaran: kategoriBeranggaran.length };
}

export function renderKesehatan(): void {
  const h = hitungKesehatan();
  const adaKeluar = data.transaksi.some(function (t) { return t.jenis === 'keluar'; });
  const adaAnggaran = Object.keys(data.anggaran).some(function (k) { return data.anggaran[k] > 0; });
  const belumLengkap = !adaKeluar && !adaAnggaran;

  let skorTeks = '—';
  let statusTeks = 'Data belum lengkap';
  let statusNada = 'kosong';
  let jumlahNyala = 0;
  if (!belumLengkap) {
    skorTeks = String(h.skor);
    statusTeks = h.skor >= 80 ? 'Sehat' : h.skor >= 60 ? 'Cukup Sehat' : h.skor >= 40 ? 'Perlu Perhatian' : 'Rapuh';
    statusNada = h.skor >= 80 ? 'baik' : h.skor >= 60 ? 'cukup' : h.skor >= 40 ? 'perhatian' : 'rapuh';
    jumlahNyala = Math.round(h.skor / 100 * 20);
  }
  $('sehat-skor').textContent = skorTeks;
  $('sehat-skor').dataset.kosong = String(belumLengkap);
  $('sehat-status').dataset.status = statusNada;
  $('sehat-status-teks').textContent = statusTeks;
  const garisTik = $('sehat-tik').children;
  for (let i = 0; i < garisTik.length; i++) {
    garisTik[i].classList.toggle('nyala', i < jumlahNyala);
  }

  const kartu: Array<{ id: string; b: BagianKesehatan }> = [
    { id: 'darurat', b: h.bagian[0] },
    { id: 'cicilan', b: h.bagian[1] },
    { id: 'sisa', b: h.bagian[2] },
    { id: 'anggaran', b: h.bagian[3] }
  ];
  kartu.forEach(function (item) {
    $('sehat-nilai-' + item.id).textContent = String(item.b.nilai);
    $('sehat-ket-' + item.id).textContent = item.b.ket;
    $('sehat-titik-' + item.id).dataset.status = tingkatSkor(item.b.nilai, item.b.maks);
  });

  let saran: string;
  let aksiTeks: string;
  let aksiTab = '';
  let aksiCatat = false;
  if (belumLengkap) {
    saran = 'Mulai dari yang kecil: catat pengeluaran hari ini, lalu atur anggaran per kategori. Skornya akan terisi sendiri.';
    aksiTeks = 'Catat Pengeluaran';
    aksiCatat = true;
  } else if (h.kas === 0 && h.keluarRata === 0) {
    saran = 'Tambahkan aset "Kas & tabungan" lalu catat pengeluaran beberapa hari, skornya akan langsung terisi.';
    aksiTeks = 'Atur Aset';
    aksiTab = 'kekayaan';
  } else if (h.skor >= 80) {
    saran = 'Kondisi Anda rapi. Jaga dengan memeriksa anggaran tiap awal bulan, dan pertimbangkan menaikkan porsi tabungan.';
    aksiTeks = 'Periksa Anggaran';
    aksiTab = 'anggaran';
  } else if (h.kas < h.keluarRata * 3) {
    saran = 'Prioritas pertama dana darurat: sisihkan ' + fmtRupiah.format(Math.ceil(Math.max(0, h.keluarRata * 6 - h.kas) / 12)) + '/bln untuk target 6 bulan dalam setahun.';
    aksiTeks = 'Atur Dana Darurat';
    aksiTab = 'tujuan';
  } else if (h.rasioCicilan > 0.3) {
    saran = 'Cicilan memakan ' + Math.round(h.rasioCicilan * 100) + '% pemasukan. Tahan di bawah 30%: kurangi cicilan baru atau tambah pemasukan tetap.';
    aksiTeks = 'Tinjau Utang';
    aksiTab = 'kekayaan';
  } else if (h.sisaRasio < 0.1) {
    saran = 'Uang yang tersisa bulan ini kurang dari 10%. Periksa kategori terbesar di tab Anggaran, biasanya di situ letak kebocorannya.';
    aksiTeks = 'Lihat Anggaran';
    aksiTab = 'anggaran';
  } else if (h.totalAnggaran && h.patuh < h.totalAnggaran) {
    saran = (h.totalAnggaran - h.patuh) + ' kategori lewat anggaran bulan ini. Kecilkan nominalnya atau turunkan pengeluaran minggu depan.';
    aksiTeks = 'Sesuaikan Anggaran';
    aksiTab = 'anggaran';
  } else {
    saran = 'Tetapkan anggaran per kategori supaya sisa uang tiap bulan bisa diprediksi, bukan tebak-tebakan.';
    aksiTeks = 'Atur Anggaran';
    aksiTab = 'anggaran';
  }
  $('sehat-saran').textContent = saran;
  $('sehat-aksi-teks').textContent = aksiTeks;
  const tombolAksi = $('sehat-aksi');
  tombolAksi.hidden = aksiCatat;
  tombolAksi.dataset.aksi = aksiCatat ? 'catat' : 'pindah';
  tombolAksi.dataset.pindah = aksiTab;
}

/* ---------- Ringkasan: tujuan terdekat ---------- */
export function renderRingkasanTujuan(): void {
  const blok = $('blok-target');
  const btn = $('btn-target');
  const aktif = data.daftarTujuan.filter(function (g) { return Number(g.terkumpul) < Number(g.target); })[0] || data.daftarTujuan[0];
  if (!aktif) {
    blok.hidden = true;
    btn.textContent = 'Pasang tujuan keuangan';
    return;
  }
  const target = Math.max(1, Number(aktif.target) || 0);
  const pct = Math.max(0, Math.min(100, Math.round((Number(aktif.terkumpul) || 0) / target * 100)));
  blok.hidden = false;
  $('label-target').textContent = 'Menuju ' + aktif.nama;
  $('pct-target').textContent = pct + '%';
  $('bar-target').style.setProperty('--w', pct + '%');
  btn.textContent = 'Kelola tujuan keuangan';
}

/* Render ulang seluruh panel keuangan (setelah simpan/hapus). */
export function renderKeuangan(): void {
  renderTujuan();
  renderKekayaan();
  renderKesehatan();
  renderRingkasanTujuan();
}
