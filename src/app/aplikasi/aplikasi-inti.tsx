'use client';

import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, FormEvent } from 'react';
import ThemeToggle from '@/components/theme-toggle';
import InstalPwa from '@/components/instal-pwa';
import { ambilSupabase } from '@/lib/supabase';
import { samarkanEmail } from '@/lib/samarkan';
import { init } from './logic/aplikasi';
import PullRefresh from './pull-refresh';
import SapaWaktu from './sapa-waktu';
import { toast } from './logic/util';
import {
  aktifkanSinkron,
  matikanSinkron,
  pesanError,
  siapkanSinkron,
} from './logic/sinkron';

/* Gaya CSS custom property --w untuk lebar batang (digunakan logika vanilla). */
const barNol = { '--w': '0%' } as CSSProperties;

/* Dua puluh garis tick untuk meteran skor Kesehatan Finansial. */
const TIK_SEHAT = Array.from({ length: 20 }, (_, i) => i);

interface PropsInti {
  userId: string;
  email: string;
  nama: string;
  onNamaBerubah: (nama: string) => void;
  onKeluar: () => void | Promise<void>;
}

export default function AplikasiInti({ userId, email, nama, onNamaBerubah, onKeluar }: PropsInti) {
  const [dialogNama, setDialogNama] = useState(false);
  const [namaInput, setNamaInput] = useState('');
  const [namaGalat, setNamaGalat] = useState('');
  const [namaSibuk, setNamaSibuk] = useState(false);
  const dialogNamaRef = useRef<HTMLDialogElement | null>(null);
  const [panduanSuara, setPanduanSuara] = useState(false);
  const dialogPanduanRef = useRef<HTMLDialogElement | null>(null);
  const [statusMuat, setStatusMuat] = useState<'memuat' | 'siap' | 'galat'>('memuat');
  const [galatMuat, setGalatMuat] = useState('');
  const [cobaMuat, setCobaMuat] = useState(0);
  const [punyaCloud, setPunyaCloud] = useState(false);

  useEffect(function () {
    const d = dialogNamaRef.current;
    if (!d) return;
    if (dialogNama && !d.open) d.showModal();
    else if (!dialogNama && d.open) d.close();
  }, [dialogNama]);

  /* Panduan suara memakai <dialog> bawaan, jadi Esc dan kunci fokus sudah
     ditangani browser. Klik di area gelap juga menutup lewat onClick di bawah. */
  useEffect(function () {
    const d = dialogPanduanRef.current;
    if (!d) return;
    if (panduanSuara && !d.open) d.showModal();
    else if (!panduanSuara && d.open) d.close();
  }, [panduanSuara]);

  // Tutup menu akun saat klik di luar atau tekan Escape.
  useEffect(function () {
    function tutup(e: Event) {
      const menu = document.querySelector<HTMLDetailsElement>('details.menu-akun[open]');
      if (!menu) return;
      if (e.type === 'keydown') {
        if ((e as KeyboardEvent).key === 'Escape') {
          menu.removeAttribute('open');
          menu.querySelector<HTMLElement>('summary')?.focus();
        }
        return;
      }
      if (e.type === 'click' && e.target instanceof Node && !menu.contains(e.target)) {
        menu.removeAttribute('open');
      }
    }
    document.addEventListener('click', tutup);
    document.addEventListener('keydown', tutup);
    return function () {
      document.removeEventListener('click', tutup);
      document.removeEventListener('keydown', tutup);
    };
  }, []);

  function bukaDialogNama(): void {
    setNamaInput(nama);
    setNamaGalat('');
    setNamaSibuk(false);
    setDialogNama(true);
  }

  async function simpanNama(e: FormEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    const bersih = namaInput.trim().replace(/\s+/g, ' ').slice(0, 30);
    if (!bersih) {
      setNamaGalat('Nama panggilan belum diisi.');
      return;
    }
    const sb = await ambilSupabase();
    if (!sb) {
      setNamaGalat('Akun belum dikonfigurasi.');
      return;
    }
    setNamaGalat('');
    setNamaSibuk(true);
    const { error } = await sb.auth.updateUser({ data: { nama: bersih } });
    setNamaSibuk(false);
    if (error) {
      setNamaGalat('Gagal menyimpan nama. Periksa koneksi lalu coba lagi.');
      return;
    }
    onNamaBerubah(bersih);
    setDialogNama(false);
    toast('Nama diperbarui.');
  }

  useEffect(function () {
    let batal = false;
    (async function () {
      let adaCloud = false;
      try {
        adaCloud = await siapkanSinkron(userId);
      } catch (err) {
        const pesanGalat =
          err instanceof Error
            ? err.message
            : err && typeof err === 'object' && 'message' in err
              ? String((err as { message?: unknown }).message)
              : String(err);
        console.error('Gagal memuat data akun:', pesanGalat);
        if (!batal) {
          setGalatMuat(pesanError(err as { code?: string; message?: string } | null | undefined, 'muat'));
          setStatusMuat('galat');
        }
        return;
      }
      if (batal) return;
      setPunyaCloud(adaCloud);
      setStatusMuat('siap');
    })();
    return function () {
      batal = true;
    };
  }, [userId, cobaMuat]);

  // init() dijalankan setelah konten tidak lagi tersembunyi agar ukuran elemen terbaca benar.
  useEffect(function () {
    if (statusMuat !== 'siap') return;
    const destroy = init();
    aktifkanSinkron(userId, punyaCloud);
    return function () {
      if (destroy) destroy();
      matikanSinkron();
    };
  }, [statusMuat, userId, punyaCloud]);

  return (
    <>
      <a className="skip-link" href="#konten-utama">Lewati ke konten utama</a>

      <header className="site">
        <div className="wrap site-inner">
          <h1 className="brand"><span className="coin" aria-hidden="true">Rp</span> Kelola&nbsp;Uang</h1>

          {/* Satu elemen untuk dua tata letak: bilah mengambang di dasar layar
              pada desktop, bilah tetap penuh dengan FAB tengah di ponsel. */}
          <nav className="nav-main" aria-label="Navigasi utama">
            <ul>
              <li><a href="#lihat-ringkasan">
                <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 3 3 10v11h6v-7h6v7h6V10Z"/></svg>
                <span>Ringkasan</span>
              </a></li>
              <li><a href="#lihat-anggaran">
                <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 3a9 9 0 1 0 9 9h-9Z"/><path d="M14 3v7h7a7 7 0 0 0-7-7Z" opacity=".55"/></svg>
                <span>Anggaran</span>
              </a></li>
              <li className="nav-catat-sel">
                <button type="button" id="nav-catat" className="nav-catat" aria-label="Catat transaksi">
                  <span className="nav-catat-ikon" aria-hidden="true">
                    <svg viewBox="0 0 24 24" focusable="false"><path d="M12 5v14M5 12h14"/></svg>
                  </span>
                  <span className="nav-catat-teks">Catat</span>
                </button>
              </li>
              <li><a href="#lihat-tujuan">
                <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm0 4a6 6 0 1 1 0 12 6 6 0 0 1 0-12Zm0 4a2 2 0 1 1 0 4 2 2 0 0 1 0-4Z"/></svg>
                <span>Tujuan</span>
              </a></li>
              <li><a href="#lihat-kekayaan">
                <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M3 20h18v2H3Zm2-2h3V9H5Zm5 0h3V5h-3Zm5 0h3v-7h-3Z"/></svg>
                <span>Aset</span>
              </a></li>
            </ul>
          </nav>

          <div className="site-aksi">
            <ThemeToggle />
            <details className="menu-akun">
              <summary
                className="menu-akun-pemicu"
                aria-label={`Menu akun ${nama || samarkanEmail(email)}`}
              >
                <span className="menu-akun-nama">{nama || samarkanEmail(email)}</span>
                <svg className="menu-akun-chevron" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                  <path d="m6 9 6 6 6-6" />
                </svg>
              </summary>
              <div className="menu-akun-isi">
                <p className="menu-akun-email" title={samarkanEmail(email)}>{samarkanEmail(email)}</p>
                <button
                  type="button"
                  className="btn-keluar"
                  onClick={(e) => {
                    e.currentTarget.closest('details')?.removeAttribute('open');
                    bukaDialogNama();
                  }}
                >
                  {nama ? 'Ubah Nama' : 'Isi Nama'}
                </button>
                <button
                  type="button"
                  id="btn-keluar"
                  className="btn-keluar"
                  onClick={(e) => {
                    e.currentTarget.closest('details')?.removeAttribute('open');
                    void onKeluar();
                  }}
                >
                  Keluar
                </button>
              </div>
            </details>
          </div>
        </div>
      </header>

      <main id="konten-utama" className="wrap">
        {statusMuat === 'siap' && <PullRefresh userId={userId} />}
        {statusMuat === 'memuat' && (
          <span className="visually-hidden" role="status">Memuat data akun…</span>
        )}
        {statusMuat === 'galat' && (
          <div className="akun-galat" role="alert">
            <p>{galatMuat}</p>
            <button
              type="button"
              className="btn-stamp"
              onClick={() => {
                setStatusMuat('memuat');
                setGalatMuat('');
                setCobaMuat((n) => n + 1);
              }}
            >
              Coba lagi
            </button>
          </div>
        )}
        <div
          id="konten-aplikasi"
          hidden={statusMuat === 'galat'}
          inert={statusMuat !== 'siap' ? true : undefined}
          data-memuat={statusMuat === 'memuat' ? 'true' : undefined}
          aria-busy={statusMuat === 'memuat' ? true : undefined}
        >
        <div className="lihat" id="lihat-ringkasan" role="region" aria-label="Ringkasan">
          <section className="hero" aria-labelledby="hero-judul">
            <div className="hero-kiri">
              <SapaWaktu nama={nama} />
              <div className="hero-head">
                <h2 id="hero-judul" className="hero-label">Saldo</h2>
                <div className="ring-filter">
                  <label htmlFor="ring-bulan">Periode</label>
                  <select id="ring-bulan" name="ring-bulan" defaultValue="semua">
                    <option value="semua">Semua bulan</option>
                  </select>
                </div>
              </div>
              <p className="hero-balance" id="hero-saldo" aria-hidden="true"><span className="rp" aria-hidden="true">Rp</span></p>
              <span className="visually-hidden" id="saldo-sr">Rp0</span>
              <p className="hero-ket" id="hero-ket">total sepanjang waktu</p>
            </div>
            <div className="hero-kanan">
              <div className="hero-entries">
                <p className="entry masuk">
                  <span id="label-masuk">Masuk bulan ini</span>
                  <span className="dots" aria-hidden="true"></span>
                  <span className="num" id="stat-masuk">Rp0</span>
                </p>
                <p className="entry keluar">
                  <span id="label-keluar">Keluar bulan ini</span>
                  <span className="dots" aria-hidden="true"></span>
                  <span className="num" id="stat-keluar">Rp0</span>
                </p>
                <p className="entry banding" id="entri-banding" hidden></p>
                <div id="blok-target" hidden>
                  <p className="entry">
                    <span id="label-target">Menuju target</span>
                    <span className="dots" aria-hidden="true"></span>
                    <span className="num" id="pct-target">0%</span>
                  </p>
                  <div className="bar-track" aria-hidden="true"><span id="bar-target" style={barNol}></span></div>
                </div>
                <button type="button" id="btn-target" className="btn-line">Pasang target tabungan</button>
              </div>
            </div>
          </section>

          <section className="panel wawasan" aria-labelledby="wawasan-judul">
            <div className="panel-kepala">
              <div>
                <h2 id="wawasan-judul">Potret Bulan Ini</h2>
                <p className="muted" id="wawasan-periode">Pengeluaran dan ritme bulan berjalan.</p>
              </div>
            </div>
            <div className="wawasan-grid">
              <article className="wawasan-sel">
                <p className="wawasan-label">Total pengeluaran</p>
                <p className="wawasan-angka" id="wawasan-total">Rp0</p>
                <p className="wawasan-ket" id="wawasan-total-ket">belum ada pengeluaran</p>
              </article>
              <article className="wawasan-sel">
                <p className="wawasan-label">Rata-rata per hari</p>
                <p className="wawasan-angka" id="wawasan-rata">Rp0</p>
                <p className="wawasan-ket" id="wawasan-rata-ket">dari 0 hari berjalan</p>
              </article>
              <article className="wawasan-sel">
                <p className="wawasan-label">Proyeksi akhir bulan</p>
                <p className="wawasan-angka" id="wawasan-proyeksi">Rp0</p>
                <p className="wawasan-ket" id="wawasan-proyeksi-ket">menunggu catatan pertama</p>
              </article>
              <article className="wawasan-sel">
                <p className="wawasan-label">Kategori terbesar</p>
                <p className="wawasan-angka wawasan-angka--kategori" id="wawasan-kategori">-</p>
                <p className="wawasan-ket" id="wawasan-kategori-ket">belum ada pengeluaran</p>
              </article>
            </div>
            <div className="wawasan-ritme">
              <div className="wawasan-ritme-kepala">
                <span className="wawasan-label">Ritme 14 hari</span>
                <span className="wawasan-ritme-satuan">pengeluaran harian</span>
              </div>
              <div className="wawasan-batang" id="wawasan-batang" role="img" aria-label="Grafik ritme pengeluaran harian"></div>
              <div className="wawasan-ritme-kaki" aria-hidden="true">
                <span id="wawasan-awal">-</span>
                <span id="wawasan-akhir">-</span>
              </div>
            </div>
          </section>

          <div className="dash">
            <section className="panel" aria-labelledby="grafik-judul">
              <div className="panel-kepala panel-kepala--grafik">
                <div>
                  <h2 id="grafik-judul">Aliran Saldo</h2>
                </div>
                <a href="#lihat-transaksi" className="tautan-riwayat" data-lihat>
                  Lihat riwayat transaksi
                </a>
              </div>
              <p className="muted">Saldo berjalan sampai hari terakhir yang tercatat. Arahkan kursor atau ketuk titiknya untuk detail hari.</p>
              <div className="grafik-wrap" id="grafik-body"></div>
              <div id="grafik-kosong" className="grafik-kosong" hidden>
                <p id="grafik-kosong-teks" className="muted">Belum cukup data untuk menggambar grafik pada periode ini.</p>
                <div className="empty-aksi-row">
                  <button type="button" id="btn-kosong-contoh" className="btn-line">Muat contoh data</button>
                </div>
              </div>
            </section>

            <section className="panel" aria-labelledby="tren-judul">
              <h2 id="tren-judul">Tren Enam Bulan</h2>
              <p className="muted">Perbandingan masuk dan keluar per bulan, yang terakhir di kanan.</p>
              <div id="tren-body" className="tren"></div>
              <div className="tren-ket" aria-hidden="true">
                <span className="k-masuk"><i></i>Masuk</span>
                <span className="k-keluar"><i></i>Keluar</span>
              </div>
            </section>
          </div>

          <section className="panel kesehatan" id="panel-kesehatan" aria-labelledby="sehat-judul">
            <div className="sehat-kepala">
              <h2 id="sehat-judul">Kesehatan Finansial</h2>
              <span className="sehat-status" id="sehat-status" data-status="kosong" aria-live="polite">
                <span id="sehat-status-teks">Data belum lengkap</span>
              </span>
            </div>

            <div className="sehat-bento">
              <div className="sehat-hero">
                <p className="sehat-sebut">Skor</p>
                <p className="sehat-skor">
                  <span className="sehat-skor-angka" id="sehat-skor" data-kosong="true">-</span>
                  <span className="sehat-skor-dari">
                    <span aria-hidden="true">/ </span>
                    <span className="visually-hidden">dari </span>
                    100
                  </span>
                </p>
                <div className="sehat-tik" id="sehat-tik" aria-hidden="true">
                  {TIK_SEHAT.map((i) => (
                    <span key={i} className="sehat-tik-garis" style={{ '--i': i } as CSSProperties}></span>
                  ))}
                </div>
              </div>

              <div className="sehat-grid">
                <article className="sehat-kartu sehat-kartu--pilih">
                  <div className="sehat-kartu-atas">
                    <h3 className="sehat-kartu-nama">
                      Dana Darurat
                    </h3>
                    <p className="sehat-kartu-nilai">
                      <strong id="sehat-nilai-darurat">0</strong>
                      <span className="sehat-kartu-maks" aria-hidden="true">/25</span>
                      <span className="visually-hidden"> dari 25</span>
                    </p>
                  </div>
                  <p className="sehat-kartu-ket" id="sehat-ket-darurat">Belum ada pengeluaran</p>
                  <button
                    type="button"
                    className="sehat-kartu-pilih"
                    data-pindah="tujuan"
                    aria-label="Dana Darurat: buka tab Tujuan"
                  >
                    Buka tab Tujuan
                  </button>
                </article>

                <article className="sehat-kartu">
                  <div className="sehat-kartu-atas">
                    <h3 className="sehat-kartu-nama">
                      Beban Cicilan
                    </h3>
                    <p className="sehat-kartu-nilai">
                      <strong id="sehat-nilai-cicilan">0</strong>
                      <span className="sehat-kartu-maks" aria-hidden="true">/25</span>
                      <span className="visually-hidden"> dari 25</span>
                    </p>
                  </div>
                  <p className="sehat-kartu-ket" id="sehat-ket-cicilan">Belum ada cicilan</p>
                </article>

                <article className="sehat-kartu">
                  <div className="sehat-kartu-atas">
                    <h3 className="sehat-kartu-nama">
                      Sisa Uang Bulan Ini
                    </h3>
                    <p className="sehat-kartu-nilai">
                      <strong id="sehat-nilai-sisa">0</strong>
                      <span className="sehat-kartu-maks" aria-hidden="true">/25</span>
                      <span className="visually-hidden"> dari 25</span>
                    </p>
                  </div>
                  <p className="sehat-kartu-ket" id="sehat-ket-sisa">Pemasukan bulan ini belum tercatat</p>
                </article>

                <article className="sehat-kartu sehat-kartu--pilih">
                  <div className="sehat-kartu-atas">
                    <h3 className="sehat-kartu-nama">
                      Disiplin Anggaran
                    </h3>
                    <p className="sehat-kartu-nilai">
                      <strong id="sehat-nilai-anggaran">0</strong>
                      <span className="sehat-kartu-maks" aria-hidden="true">/25</span>
                      <span className="visually-hidden"> dari 25</span>
                    </p>
                  </div>
                  <p className="sehat-kartu-ket" id="sehat-ket-anggaran">Belum ada anggaran</p>
                  <button
                    type="button"
                    className="sehat-kartu-pilih"
                    data-pindah="anggaran"
                    aria-label="Disiplin Anggaran: buka tab Anggaran"
                  >
                    Buka tab Anggaran
                  </button>
                </article>
              </div>
            </div>

            <div className="sehat-kaki">
              <p className="sehat-saran" id="sehat-saran">Catat pengeluaran dan atur anggaran per kategori agar skor terisi.</p>
              <button type="button" className="btn-stamp sehat-aksi" id="sehat-aksi">
                <span id="sehat-aksi-teks">Catat Pengeluaran</span>
              </button>
            </div>
          </section>
        </div>

        <div className="lihat" id="lihat-transaksi" role="region" aria-label="Transaksi" hidden>
          <section className="panel" aria-labelledby="riwayat-judul">
            <h2 id="riwayat-judul">Buku Transaksi</h2>
            <p className="muted">Cari, saring, dan unduh catatanmu.</p>

            <search>
              <div className="buku-kontrol">
                <form id="form-filter" className="filter-bar" aria-labelledby="filter-judul">
                  <h2 id="filter-judul" className="visually-hidden">Filter transaksi</h2>
                  <div className="field">
                    <label htmlFor="filter-bulan">Bulan</label>
                    <select id="filter-bulan" name="bulan" defaultValue="semua">
                      <option value="semua">Semua bulan</option>
                    </select>
                  </div>
                  <div className="field">
                    <label htmlFor="filter-jenis">Jenis</label>
                    <select id="filter-jenis" name="jenis" defaultValue="semua">
                      <option value="semua">Semua jenis</option>
                      <option value="masuk">Pemasukan</option>
                      <option value="keluar">Pengeluaran</option>
                      <option value="transfer">Transfer</option>
                    </select>
                  </div>
                  <div className="field" style={{ flex: '2 1 14rem' }}>
                    <label htmlFor="filter-cari">Cari keterangan</label>
                    <input type="search" id="filter-cari" name="cari" placeholder="mis. belanja, gaji" autoCorrect="off" autoCapitalize="none" spellCheck={false} />
                  </div>
                  <button type="submit">Terapkan</button>
                </form>
                <div className="filter-utilitas" role="group" aria-label="Unduh, cadangkan, dan pulihkan data">
                  <button type="button" id="btn-csv">Unduh CSV</button>
                  <button type="button" id="btn-backup">Backup JSON</button>
                  <button type="button" id="btn-impor">Impor JSON</button>
                </div>
                <input type="file" id="impor-json" accept=".json,application/json" hidden aria-hidden="true" tabIndex={-1} />
              </div>
            </search>

            <div className="pilih-bar" role="group" aria-label="Pilih catatan untuk dihapus">
              <label className="pilih-semua" htmlFor="pilih-semua">
                <input type="checkbox" id="pilih-semua" />
                <span>Pilih semua yang tampil</span>
              </label>
              <span id="pilih-info" className="pilih-info" aria-live="polite">Belum ada catatan dipilih</span>
              <div className="pilih-aksi">
                <button type="button" id="btn-batal-pilih" className="btn-ghost" hidden>Batal pilih</button>
                <button type="button" id="btn-hapus-terpilih" className="btn-ghost btn-danger" disabled>Hapus terpilih</button>
              </div>
            </div>

            <div className="table-wrapper" role="region" aria-labelledby="tabel-caption" tabIndex={0}>
              <table>
                <caption id="tabel-caption">Daftar transaksi keuanganmu</caption>
                <thead>
                  <tr>
                    <th scope="col">Keterangan</th>
                    <th scope="col">Tanggal</th>
                    <th scope="col">Kategori</th>
                    <th scope="col">Akun</th>
                    <th scope="col">Jenis</th>
                    <th scope="col">Jumlah</th>
                    <th scope="col">Aksi</th>
                  </tr>
                </thead>
                <tbody id="tabel-body"></tbody>
              </table>
            </div>
            <p id="tabel-info" className="muted tabel-info" aria-live="polite" hidden></p>
            <div id="tabel-more" className="tabel-more" hidden>
              <button type="button" id="btn-muat-lagi">Tampilkan baris berikutnya</button>
            </div>
            <p id="tabel-kosong" className="empty-state" hidden></p>
          </section>
        </div>

        <div className="lihat" id="lihat-anggaran" role="region" aria-label="Anggaran" hidden>
          <section className="panel" aria-labelledby="kategori-judul">
            <div className="panel-kepala">
              <div>
                <h2 id="kategori-judul">Pengeluaran per Kategori</h2>
                <p className="muted">Bulan terpilih, dari yang terbesar.</p>
              </div>
              <button type="button" id="btn-anggaran" className="btn-stamp">Atur Anggaran</button>
            </div>
            <div id="anggaran-ringkas" className="ringkas anggaran-ringkas" hidden></div>
            <ul className="cat-list" id="daftar-kategori"></ul>
            <div id="kategori-kosong" className="empty-state" hidden>
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <path d="M12 3a9 9 0 1 0 9 9h-9V3Z" />
                <path d="M14 3v7h7a7 7 0 0 0-7-7Z" />
              </svg>
              <p>Belum ada pengeluaran bulan ini. Begitu kamu mencatat, kategori terbesar muncul di sini.</p>
              <div className="empty-aksi-row">
                <button type="button" id="btn-kat-anggaran" className="btn-stamp">Atur Anggaran</button>
              </div>
            </div>
          </section>
        </div>

        <div className="lihat" id="lihat-tujuan" role="region" aria-label="Tujuan keuangan" hidden>
          <section className="panel" aria-labelledby="tujuan-judul">
            <div className="panel-kepala">
              <div>
                <h2 id="tujuan-judul">Tujuan Keuangan</h2>
                <p className="muted">Dana darurat, pendidikan, rumah. Satu tujuan satu baris.</p>
              </div>
              <button type="button" id="btn-tujuan-baru" className="btn-stamp">+ Tujuan Baru</button>
            </div>
            <div id="tujuan-ringkas" className="ringkas tujuan-ringkas" hidden></div>
            <ul className="tujuan-list" id="daftar-tujuan"></ul>
            <div id="tujuan-kosong" className="empty-state" hidden>
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <circle cx="12" cy="12" r="8" />
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v4M12 18v4M2 12h4M18 12h4" />
              </svg>
              <p>Belum ada tujuan. Mulai dari dana darurat: enam kali pengeluaran bulananmu.</p>
              <div className="empty-aksi-row">
                <button type="button" id="btn-tujuan-kosong" className="btn-stamp">Buat Tujuan Pertama</button>
              </div>
            </div>
          </section>
        </div>

        <div className="lihat" id="lihat-kekayaan" role="region" aria-label="Kekayaan bersih" hidden>
          <section className="panel networth" aria-labelledby="kekayaan-judul">
            <h2 className="hero-label" id="kekayaan-judul">Kekayaan bersih</h2>
            <p className="networth-angka" id="networth-angka">Rp0</p>
            <p className="muted" id="networth-ket">Total aset dikurangi total utang.</p>
            <div className="networth-rasio">
              <div className="bar-track" aria-hidden="true"><span id="networth-bar" style={barNol}></span></div>
              <p className="muted" id="networth-rasio-ket">Belum ada data aset atau utang.</p>
            </div>
          </section>

          <div className="dash">
            <section className="panel" aria-labelledby="aset-judul">
              <div className="panel-kepala">
                <div>
                  <h2 id="aset-judul">Aset</h2>
                  <p className="muted">Tabungan, investasi, kendaraan yang kamu miliki.</p>
                </div>
                <button type="button" id="btn-aset-baru" className="btn-kecil">+ Aset</button>
              </div>
              <ul className="kekayaan-list" id="daftar-aset"></ul>
              <div id="aset-kosong" className="empty-state" hidden>
                <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                  <path d="M4 8h16v12H4Z" />
                  <path d="M4 8V5l6-2 2 5" />
                </svg>
                <p>Belum ada aset tercatat. Tambahkan tabungan atau barang berharga supaya kekayaan bersihmu terlihat.</p>
                <div className="empty-aksi-row">
                  <button type="button" id="btn-aset-kosong" className="btn-stamp">Tambah Aset Pertama</button>
                </div>
              </div>
              <p className="kekayaan-total">Total aset <strong id="total-aset">Rp0</strong></p>
            </section>

            <section className="panel" aria-labelledby="utang-judul">
              <div className="panel-kepala">
                <div>
                  <h2 id="utang-judul">Utang</h2>
                  <p className="muted">Yang masih harus dibayar dan cicilannya tiap bulan.</p>
                </div>
                <button type="button" id="btn-utang-baru" className="btn-kecil">+ Utang</button>
              </div>
              <ul className="kekayaan-list" id="daftar-utang"></ul>
              <div id="utang-kosong" className="empty-state" hidden>
                <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                  <path d="M20 6 9 17l-5-5" />
                </svg>
                <p>Belum ada utang tercatat. Pertahankan. Kalau nanti ada cicilan, catat di sini agar rasio utang terpantau.</p>
                <div className="empty-aksi-row">
                  <button type="button" id="btn-utang-kosong" className="btn-stamp">Tambah Utang</button>
                </div>
              </div>
              <p className="kekayaan-total">Total utang <strong id="total-utang">Rp0</strong></p>
              <p className="muted" id="cicilan-ket">Cicilan per bulan Rp0.</p>
            </section>
          </div>
        </div>
        </div>

      </main>

      <footer className="site">
        <div className="wrap footer-inner">
          <p>Catatan keuanganmu tersimpan di akunmu dan disinkronkan antar perangkat.</p>
          <p className="footer-links">
            <a href="/privasi">Kebijakan Privasi</a>
            <span className="footer-pemisah" aria-hidden="true">·</span>
            <a href="/syarat">Ketentuan Layanan</a>
            <span className="footer-pemisah" aria-hidden="true">·</span>
            <button
              type="button"
              id="btn-panduan-suara"
              className="tautan-footer"
              aria-haspopup="dialog"
              onClick={() => setPanduanSuara(true)}
            >
              Panduan Suara
            </button>
            <span className="footer-pemisah" aria-hidden="true">·</span>
            <InstalPwa />
          </p>
        </div>
      </footer>

      <dialog id="dialog-form" aria-labelledby="judul-form">
        <form id="form-transaksi" noValidate>
          <h2 id="judul-form">Catat Transaksi</h2>
          <p className="muted" id="desk-form">Isi detail uang yang masuk atau keluar.</p>

          {/* Tombol mikrofon ringkas sejajar judul. Tingginya 40px dan hanya
              ikon + teks pendek supaya tidak menambah tinggi sheet di 360px.
              Disembunyikan sampai skrip memastikan browser mendukung suara. */}
          <div className="suara-baris" id="suara-baris" hidden>
            <button type="button" id="btn-buka-suara" className="btn-suara">
              <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="7.5" y="2.5" width="5" height="9" rx="2.5" />
                <path d="M4.5 9.5a5.5 5.5 0 0 0 11 0" />
                <path d="M10 15v2.5" />
              </svg>
              Suara
            </button>
            <span className="suara-petunjuk">Ucapkan satu kalimat, tanpa mengetik.</span>
          </div>
          <p className="suara-cadangan" id="suara-cadangan" hidden></p>

          <fieldset className="field">
            <legend>Jenis transaksi</legend>
            <div className="type-choice">
              <label><input type="radio" name="jenis" value="keluar" defaultChecked /> Pengeluaran</label>
              <label><input type="radio" name="jenis" value="masuk" /> Pemasukan</label>
              <label><input type="radio" name="jenis" value="transfer" /> Transfer</label>
            </div>
          </fieldset>

          <div className="field">
            <label htmlFor="f-jumlah">Jumlah (Rp) <span aria-hidden="true">*</span></label>
            <span id="f-jumlah-hint" className="hint">Contoh: 250.000</span>
            <input type="text" id="f-jumlah" name="jumlah" inputMode="decimal" autoComplete="off"
                   aria-describedby="f-jumlah-hint" data-error="f-jumlah-error" required />
            <div id="f-jumlah-error" className="error-msg">Masukkan angka jumlah yang valid, lebih besar dari nol.</div>
          </div>

          <div className="field">
            <label htmlFor="f-keterangan">Keterangan <span aria-hidden="true">*</span></label>
            <input type="text" id="f-keterangan" name="keterangan" maxLength={80} autoComplete="off"
                   data-error="f-keterangan-error" required />
            <div id="f-keterangan-error" className="error-msg">Tulis keterangan singkat, misalnya &ldquo;belanja mingguan&rdquo;.</div>
          </div>

          <div className="form-grid">
            <div className="field" id="field-kategori">
              <label htmlFor="f-kategori">Kategori</label>
              <input type="text" id="f-kategori" name="kategori" list="opsi-kategori" maxLength={40} autoComplete="off" autoCorrect="off" autoCapitalize="none" spellCheck={false} placeholder="pilih atau tulis sendiri" />
              <datalist id="opsi-kategori"></datalist>
            </div>
            <div className="field">
              <label htmlFor="f-tanggal">Tanggal</label>
              <input type="date" id="f-tanggal" name="tanggal" data-error="f-tanggal-error" required />
              <div id="f-tanggal-error" className="error-msg">Pilih tanggal transaksi.</div>
            </div>
          </div>

          <div className="field" id="field-akun">
            <label htmlFor="f-akun">Sumber dana / Akun</label>
            <div className="pilih-bungkus">
              <select id="f-akun" name="akun" defaultValue="Tunai">
                <option value="Tunai">Tunai</option>
                <option value="Bank">Bank</option>
                <option value="E-Wallet">E-Wallet</option>
              </select>
              <svg className="pilih-chevron" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M4 6l4 4 4-4" />
              </svg>
            </div>
          </div>

          <div className="form-grid" id="field-transfer" hidden>
            <div className="field">
              <label htmlFor="f-dari">Dari akun</label>
              <div className="pilih-bungkus">
                <select id="f-dari" name="dari" defaultValue="Tunai">
                  <option value="Tunai">Tunai</option>
                  <option value="Bank">Bank</option>
                  <option value="E-Wallet">E-Wallet</option>
                </select>
                <svg className="pilih-chevron" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M4 6l4 4 4-4" />
                </svg>
              </div>
            </div>
            <div className="field">
              <label htmlFor="f-ke">Ke akun</label>
              <div className="pilih-bungkus">
                <select id="f-ke" name="ke" defaultValue="Bank">
                  <option value="Tunai">Tunai</option>
                  <option value="Bank">Bank</option>
                  <option value="E-Wallet">E-Wallet</option>
                </select>
                <svg className="pilih-chevron" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M4 6l4 4 4-4" />
                </svg>
              </div>
            </div>
          </div>

          <div className="dialog-actions">
            <button type="button" id="btn-batal" className="btn-ghost">Batal</button>
            <button type="submit" id="btn-simpan" className="btn-stamp">Simpan Transaksi</button>
          </div>
        </form>
      </dialog>

      {/* Dialog suara disusun sebagai sheet: judul tetap di atas, isi yang
          digulir di tengah, dan baris aksi menetap di dasar. Tanpa pemisahan
          ini baris Kategori tertutup tombol Simpan di layar pendek. */}
      <dialog id="dialog-suara" aria-labelledby="judul-suara">
        <div className="suara-kepala">
          <h2 id="judul-suara">Catat lewat suara</h2>
          <p className="muted" id="desk-suara">Ucapkan satu kalimat, misalnya &ldquo;beli kopi 25 ribu&rdquo;. Hasilnya muncul di sini sebelum disimpan.</p>
        </div>
        <div className="suara-isi">
          {/* Tombol menentukan arah bicara: "pengeluaran" atau "pemasukan".
              Tanpa kata kunci, jenisnya mengikuti pilihan ini. */}
          <div className="suara-arah" role="group" aria-labelledby="suara-arah-label">
            <p className="suara-arah-label" id="suara-arah-label">Arah uang</p>
            <div className="suara-arah-pilihan">
              <label><input type="radio" name="arah-suara" value="keluar" defaultChecked /><span>Pengeluaran</span></label>
              <label><input type="radio" name="arah-suara" value="masuk" /><span>Pemasukan</span></label>
              <label><input type="radio" name="arah-suara" value="transfer" /><span>Transfer</span></label>
            </div>
          </div>

          <button type="button" id="btn-suarakan" className="btn-suarakan" aria-pressed="false">
            <span className="suara-lingkar" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="9" y="3" width="6" height="11" rx="3" />
                <path d="M5 11a7 7 0 0 0 14 0" />
                <path d="M12 18v3" />
              </svg>
            </span>
            <span id="btn-suarakan-label">Tekan untuk bicara</span>
          </button>

          <p className="suara-status" id="suara-status" role="status" aria-live="polite">
            Tekan tombol, lalu ucapkan nominal dan keterangannya.
          </p>

          {/* Transkrip langsung. Muncul selama mendengarkan dan tetap tampil
              sesudahnya supaya pengguna bisa membaca ulang apa yang tertangkap
              sebelum menyimpan. */}
          <div className="suara-transkrip" id="suara-transkrip" hidden>
            <p className="suara-transkrip-label" id="suara-transkrip-label">Terdengar</p>
            <p className="suara-transkrip-teks" id="suara-transkrip-teks"></p>
          </div>

          {/* Muncul hanya saat pengenalan suara tidak bisa dipakai, supaya
              pengguna tahu jalan lain yang pasti bekerja. */}
          <div className="suara-bantuan" id="suara-bantuan" hidden>
            <p id="suara-bantuan-teks">Browser ini tidak bisa memakai pengenalan suara. Dua jalan yang tersedia:</p>
            <ol id="suara-bantuan-langkah">
              <li>Buka halaman ini lewat Chrome di ponsel Android, lalu ulangi. Pengenalan suara di sana berjalan tanpa layanan tambahan.</li>
              <li>Ketik saja transaksinya. Semua kolom yang sama tersedia di form Catat.</li>
            </ol>
            <button type="button" id="btn-suara-tulis" className="btn-stamp">Ketik transaksi</button>
          </div>

          {/* Balasan singkat AI: satu kalimat yang merangkum hasil dan menanyakan
              kesesuaiannya. Isinya disusun dari hasil parser, jadi tidak ada
              angka yang muncul tanpa terbaca dari ucapan. */}
          <div className="suara-jawab" id="suara-jawab" hidden>
            <p id="suara-jawab-teks"></p>
          </div>

          {/* Ringkasan hasil. Disembunyikan sampai ada kalimat terbaca. */}
          <div className="suara-ringkasan" id="suara-ringkasan" hidden>
            <dl className="suara-daftar">
              <div>
                <dt>Jenis</dt>
                <dd id="suara-r-jenis">-</dd>
              </div>
              <div>
                <dt>Jumlah</dt>
                <dd id="suara-r-jumlah">-</dd>
              </div>
              <div>
                <dt>Keterangan</dt>
                <dd id="suara-r-keterangan">-</dd>
              </div>
              <div>
                <dt>Kategori</dt>
                <dd id="suara-r-kategori">-</dd>
              </div>
              <div>
                <dt>Akun</dt>
                <dd id="suara-r-akun">-</dd>
              </div>
            </dl>
            {/* Dua isian pembetulan: arah uang dan sumber dana. Keduanya
                sering terlewat saat kalimat terpotong, dan tidak semua orang
                mau mengulangi ucapan hanya untuk membetulkan satu kata. */}
            <div className="suara-betulkan">
              <div className="suara-betulkan-baris">
                <label htmlFor="suara-jenis">Jenis</label>
                <div className="pilih-bungkus">
                  <select id="suara-jenis" name="jenis-suara" defaultValue="keluar">
                    <option value="keluar">Pengeluaran</option>
                    <option value="masuk">Pemasukan</option>
                    <option value="transfer">Transfer</option>
                  </select>
                  <svg className="pilih-chevron" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M4 6l4 4 4-4" />
                  </svg>
                </div>
              </div>
              <div className="suara-betulkan-baris" id="suara-betulkan-akun">
                <label htmlFor="suara-akun">Sumber dana</label>
                <div className="pilih-bungkus">
                  <select id="suara-akun" name="akun-suara" defaultValue="Tunai">
                    {/* Pilihan kosong hanya muncul saat QRIS disebut tanpa
                        dompet atau bank sumbernya; pengguna wajib memilih. */}
                    <option value="">Pilih sumber dana</option>
                    <option value="Tunai">Tunai</option>
                    <option value="Bank">Bank</option>
                    <option value="E-Wallet">E-Wallet</option>
                  </select>
                  <svg className="pilih-chevron" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M4 6l4 4 4-4" />
                  </svg>
                </div>
              </div>
              {/* Tanggal ikut bisa dibetulkan sebelum simpan. Kalau kalimatnya
                  menyebut "kemarin" atau "tiga hari lalu", parser mengisinya;
                  kalau tidak, nilainya hari ini. */}
              <div className="suara-betulkan-baris">
                <label htmlFor="suara-tanggal">Tanggal</label>
                <input type="date" id="suara-tanggal" name="tanggal-suara" />
              </div>
            </div>
            <p className="suara-catatan" id="suara-catatan"></p>
          </div>
        </div>

        <div className="dialog-actions suara-aksi">
          <button type="button" id="btn-suara-batal" className="btn-ghost">Batal</button>
          <button type="button" id="btn-suara-ulangi" className="btn-ghost" hidden>Ulangi</button>
          <button type="button" id="btn-suara-simpan" className="btn-stamp" hidden>Simpan</button>
        </div>
      </dialog>

      <dialog id="dialog-hapus" aria-labelledby="judul-hapus">
        <h2 id="judul-hapus">Hapus transaksi ini?</h2>
        <p id="hapus-detail" className="muted"></p>
        <div className="dialog-actions">
          <button type="button" id="btn-hapus-batal" className="btn-ghost">Batal</button>
          <button type="button" id="btn-hapus-ya" className="btn-danger">Ya, Hapus</button>
        </div>
      </dialog>

      <dialog id="dialog-anggaran" aria-labelledby="judul-anggaran">
        <form id="form-anggaran" noValidate>
          <h2 id="judul-anggaran">Atur Anggaran Bulanan</h2>
          <p className="muted">Kosongkan kolom untuk menghapus anggaran kategori tersebut.</p>
          <div id="daftar-input-anggaran" className="anggaran-grid"></div>
          <div className="dialog-actions">
            <button type="button" id="btn-anggaran-batal" className="btn-ghost">Batal</button>
            <button type="submit" id="btn-anggaran-simpan" className="btn-stamp">Simpan Anggaran</button>
          </div>
        </form>
      </dialog>

      <dialog id="dialog-tujuan" aria-labelledby="judul-dialog-tujuan">
        <form id="form-tujuan" noValidate>
          <h2 id="judul-dialog-tujuan">Tujuan Baru</h2>
          <p className="muted" id="ket-dialog-tujuan">Tentukan jumlah yang ingin dicapai dan berapa yang sudah terkumpul.</p>
          <div className="field">
            <label htmlFor="g-nama">Nama tujuan</label>
            <input type="text" id="g-nama" name="nama" maxLength={40} autoComplete="off" placeholder="mis. Dana darurat" data-error="g-nama-error" required />
            <div className="error-msg" id="g-nama-error">Tulis nama tujuannya, misalnya Dana darurat.</div>
          </div>
          <div className="field">
            <label htmlFor="g-target">Jumlah target (Rp)</label>
            <input type="text" id="g-target" name="target" inputMode="decimal" autoComplete="off" placeholder="mis. 10000000" data-error="g-target-error" required />
            <div className="error-msg" id="g-target-error">Masukkan angka target lebih besar dari nol.</div>
          </div>
          <div className="field">
            <label htmlFor="g-terkumpul">Sudah terkumpul (Rp)</label>
            <input type="text" id="g-terkumpul" name="terkumpul" inputMode="decimal" autoComplete="off" placeholder="0" data-error="g-terkumpul-error" />
            <div className="error-msg" id="g-terkumpul-error">Angka terkumpul tidak boleh negatif.</div>
          </div>
          <div className="field">
            <label htmlFor="g-tenggat">Target selesai (opsional)</label>
            <input type="date" id="g-tenggat" name="tenggat" data-error="g-tenggat-error" />
            <div className="error-msg" id="g-tenggat-error">Tanggal tidak valid.</div>
          </div>
          <div className="dialog-actions">
            <button type="button" id="btn-tujuan-hapus" className="btn-ghost btn-danger" hidden>Hapus</button>
            <span className="spacer"></span>
            <button type="button" id="btn-tujuan-batal" className="btn-ghost">Batal</button>
            <button type="submit" className="btn-stamp">Simpan Tujuan</button>
          </div>
        </form>
      </dialog>

      <dialog id="dialog-setor" aria-labelledby="judul-dialog-setor">
        <form id="form-setor" noValidate>
          <h2 id="judul-dialog-setor">Setor ke Tujuan</h2>
          <p className="muted" id="ket-dialog-setor">Masukkan jumlah yang kamu sisihkan sekarang.</p>
          <div className="field">
            <label htmlFor="s-jumlah">Jumlah setoran (Rp)</label>
            <input type="text" id="s-jumlah" name="jumlah" inputMode="decimal" autoComplete="off" placeholder="mis. 500000" data-error="s-jumlah-error" required />
            <div className="error-msg" id="s-jumlah-error">Masukkan angka lebih besar dari nol.</div>
          </div>
          <div className="dialog-actions">
            <span className="spacer"></span>
            <button type="button" id="btn-setor-batal" className="btn-ghost">Batal</button>
            <button type="submit" className="btn-stamp">Setor</button>
          </div>
        </form>
      </dialog>

      <dialog id="dialog-aset" aria-labelledby="judul-dialog-aset">
        <form id="form-aset" noValidate>
          <h2 id="judul-dialog-aset">Aset Baru</h2>
          <p className="muted">Hanya nama dan nilainya. Tidak ada nomor rekening yang diminta.</p>
          <div className="field">
            <label htmlFor="a-nama">Nama aset</label>
            <input type="text" id="a-nama" name="nama" maxLength={40} autoComplete="off" placeholder="mis. Tabungan BCA" data-error="a-nama-error" required />
            <div className="error-msg" id="a-nama-error">Tulis nama asetnya.</div>
          </div>
          <div className="field">
            <label htmlFor="a-jenis">Jenis</label>
            <select id="a-jenis" name="jenis">
              <option>Kas &amp; tabungan</option>
              <option>Investasi</option>
              <option>Properti</option>
              <option>Kendaraan</option>
              <option>Piutang</option>
              <option>Lainnya</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="a-nilai">Nilai sekarang (Rp)</label>
            <input type="text" id="a-nilai" name="nilai" inputMode="decimal" autoComplete="off" placeholder="mis. 5000000" data-error="a-nilai-error" required />
            <div className="error-msg" id="a-nilai-error">Masukkan nilai aset lebih besar dari nol.</div>
          </div>
          <div className="dialog-actions">
            <button type="button" id="btn-aset-hapus" className="btn-ghost btn-danger" hidden>Hapus</button>
            <span className="spacer"></span>
            <button type="button" id="btn-aset-batal" className="btn-ghost">Batal</button>
            <button type="submit" className="btn-stamp">Simpan Aset</button>
          </div>
        </form>
      </dialog>

      <dialog id="dialog-utang" aria-labelledby="judul-dialog-utang">
        <form id="form-utang" noValidate>
          <h2 id="judul-dialog-utang">Utang Baru</h2>
          <p className="muted">Cicilan per bulan dipakai untuk menghitung skor kesehatan finansial.</p>
          <div className="field">
            <label htmlFor="h-nama">Nama utang</label>
            <input type="text" id="h-nama" name="nama" maxLength={40} autoComplete="off" placeholder="mis. Cicilan motor" data-error="h-nama-error" required />
            <div className="error-msg" id="h-nama-error">Tulis nama utangnya.</div>
          </div>
          <div className="field">
            <label htmlFor="h-sisa">Sisa utang (Rp)</label>
            <input type="text" id="h-sisa" name="sisa" inputMode="decimal" autoComplete="off" placeholder="mis. 8000000" data-error="h-sisa-error" required />
            <div className="error-msg" id="h-sisa-error">Masukkan sisa utang lebih besar dari nol.</div>
          </div>
          <div className="field">
            <label htmlFor="h-cicilan">Cicilan per bulan (Rp)</label>
            <input type="text" id="h-cicilan" name="cicilan" inputMode="decimal" autoComplete="off" placeholder="mis. 700000" data-error="h-cicilan-error" />
            <div className="error-msg" id="h-cicilan-error">Angka cicilan tidak valid.</div>
          </div>
          <div className="dialog-actions">
            <button type="button" id="btn-utang-hapus" className="btn-ghost btn-danger" hidden>Hapus</button>
            <span className="spacer"></span>
            <button type="button" id="btn-utang-batal" className="btn-ghost">Batal</button>
            <button type="submit" className="btn-stamp">Simpan Utang</button>
          </div>
        </form>
      </dialog>

      <dialog
        id="dialog-nama"
        ref={dialogNamaRef}
        aria-labelledby="judul-dialog-nama"
        onClose={() => setDialogNama(false)}
        onClick={(e) => {
          if (e.target === e.currentTarget) setDialogNama(false);
        }}
      >
        <form onSubmit={simpanNama} noValidate>
          <h2 id="judul-dialog-nama">Nama Panggilan</h2>
          <p className="muted">Isi nama panggilan, maksimal 30 karakter.</p>
          <div className="field">
            <label htmlFor="p-nama">Nama panggilan</label>
            <span className="hint">Maksimal 30 karakter.</span>
            <input
              type="text"
              id="p-nama"
              name="nama"
              maxLength={30}
              autoComplete="nickname"
              value={namaInput}
              onChange={(e) => setNamaInput(e.target.value)}
            />
          </div>
          <div className="auth-pesan" role="alert" aria-live="assertive">
            {namaGalat && <p className="auth-error">{namaGalat}</p>}
          </div>
          <div className="dialog-actions">
            <button type="button" className="btn-ghost" onClick={() => setDialogNama(false)}>
              Batal
            </button>
            <button type="submit" className="btn-stamp" disabled={namaSibuk}>
              {namaSibuk ? 'Menyimpan…' : 'Simpan Nama'}
            </button>
          </div>
        </form>
      </dialog>

      <dialog
        id="dialog-panduan-suara"
        ref={dialogPanduanRef}
        aria-labelledby="judul-panduan-suara"
        onClose={() => setPanduanSuara(false)}
        onClick={(e) => {
          if (e.target === e.currentTarget) setPanduanSuara(false);
        }}
      >
        <h2 id="judul-panduan-suara">Panduan Suara</h2>
        <p className="muted">
          Ucapkan satu kalimat di tombol Suara, langsung sebut nama dompet digital atau bank yang dipakai
          supaya akun terisi otomatis.
        </p>
        <div className="panduan-isi">
          <section className="panduan-asal">
            <h3>Dompet digital</h3>
            <p className="panduan-contoh">&ldquo;Kopi 15 ribu pakai DANA&rdquo;</p>
            <p className="panduan-dikenal">DANA, OVO, GoPay, ShopeePay, LinkAja</p>
          </section>
          <section className="panduan-asal">
            <h3>Bank</h3>
            <p className="panduan-contoh">&ldquo;Gaji masuk 2 juta transfer BCA&rdquo;</p>
            <p className="panduan-dikenal">BCA/BCA Mobile, BRI/BRImo, BNI, Mandiri/Livin&rsquo;, BSI, Jago, SeaBank</p>
          </section>
          <section className="panduan-asal">
            <h3>Tunai</h3>
            <p className="panduan-contoh">&ldquo;Bayar parkir 5 ribu tunai&rdquo;</p>
            <p className="panduan-dikenal">Tanpa menyebut dompet digital atau bank, akun otomatis terisi Tunai.</p>
          </section>
        </div>
        <div className="dialog-actions">
          <button type="button" className="btn-stamp" onClick={() => setPanduanSuara(false)}>
            Tutup
          </button>
        </div>
      </dialog>

      <div id="toast" className="toast" role="status" aria-live="polite"></div>
    </>
  );
}

