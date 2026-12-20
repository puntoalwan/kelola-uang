'use client';

import { useEffect, useState } from 'react';
import type { CSSProperties } from 'react';
import type { Session } from '@supabase/supabase-js';
import ThemeToggle from '@/components/theme-toggle';
import { supabase } from '@/lib/supabase';
import { sedangResetSandi } from '@/lib/auth-flow';
import './aplikasi.css';
import { init } from './logic/aplikasi';
import {
  aktifkanSinkron,
  bersihkanDataLokal,
  flushSinkron,
  matikanSinkron,
  siapkanSinkron,
} from './logic/sinkron';
import AuthPanel from './auth-panel';

/* Gaya CSS custom property --w untuk lebar batang (digunakan logika vanilla). */
const barNol = { '--w': '0%' } as CSSProperties;

/* Dua puluh garis tick untuk meteran skor Kesehatan Finansial. */
const TIK_SEHAT = Array.from({ length: 20 }, (_, i) => i);

export default function Aplikasi() {
  const [sesi, setSesi] = useState<Session | null | undefined>(supabase ? undefined : null);

  useEffect(function () {
    if (!supabase) return;
    let aktif = true;
    supabase.auth
      .getSession()
      .then(function ({ data }) {
        if (aktif) setSesi(data.session);
      })
      .catch(function () {
        if (aktif) setSesi(null);
      });
    const { data: langganan } = supabase.auth.onAuthStateChange(function (_event, s) {
      if (sedangResetSandi()) return;
      setSesi(s);
    });
    return function () {
      aktif = false;
      langganan.subscription.unsubscribe();
    };
  }, []);

  async function keluar(): Promise<void> {
    await flushSinkron();
    await supabase?.auth.signOut();
    bersihkanDataLokal();
  }

  if (sesi === undefined) {
    return (
      <>
        <a className="skip-link" href="#konten-utama">Lewati ke konten utama</a>
        <header className="site">
          <div className="wrap site-inner">
            <h1 className="brand"><span className="coin" aria-hidden="true">Rp</span> Kelola&nbsp;Uang</h1>
            <span className="spacer"></span>
            <ThemeToggle />
          </div>
        </header>
        <main id="konten-utama" className="wrap auth-wrap">
          <p className="auth-muat muted" role="status">Memeriksa sesi…</p>
        </main>
      </>
    );
  }

  if (!sesi) {
    return (
      <>
        <a className="skip-link" href="#konten-utama">Lewati ke konten utama</a>
        <header className="site">
          <div className="wrap site-inner">
            <h1 className="brand"><span className="coin" aria-hidden="true">Rp</span> Kelola&nbsp;Uang</h1>
            <span className="spacer"></span>
            <ThemeToggle />
          </div>
        </header>
        <AuthPanel onSelesai={setSesi} />
        <footer className="site footer-auth">
          <div className="wrap footer-inner">
            <p>Kelola Uang, buku tabungan digital Anda. Data keuangan tersimpan di akun Anda.</p>
            <p><a href="/privasi">Kebijakan Privasi</a> · <a href="/syarat">Ketentuan Layanan</a></p>
          </div>
        </footer>
      </>
    );
  }

  return (
    <AplikasiInti
      key={sesi.user.id}
      userId={sesi.user.id}
      email={sesi.user.email || 'Akun Anda'}
      onKeluar={keluar}
    />
  );
}

interface PropsInti {
  userId: string;
  email: string;
  onKeluar: () => void | Promise<void>;
}

function AplikasiInti({ userId, email, onKeluar }: PropsInti) {
  useEffect(function () {
    let batal = false;
    let destroy: (() => void) | undefined;
    (async function () {
      let punyaCloud = false;
      try {
        punyaCloud = await siapkanSinkron(userId);
      } catch (err) {
        console.error('Gagal memuat data akun:', err);
      }
      if (batal) return;
      destroy = init();
      aktifkanSinkron(userId, punyaCloud);
    })();
    return function () {
      batal = true;
      if (destroy) destroy();
      matikanSinkron();
    };
  }, [userId]);

  return (
    <>
      <a className="skip-link" href="#konten-utama">Lewati ke konten utama</a>

      <header className="site">
        <div className="wrap site-inner">
          <h1 className="brand"><span className="coin" aria-hidden="true">Rp</span> Kelola&nbsp;Uang</h1>
          <span className="spacer"></span>
          <ThemeToggle />
          <button type="button" id="btn-tambah" className="btn-stamp">+ Catat Transaksi</button>
        </div>
      </header>

      <main id="konten-utama" className="wrap">
        <div className="akun-bar">
          <span className="akun-email">Masuk sebagai <strong>{email}</strong></span>
          <button type="button" id="btn-keluar" className="btn-keluar" onClick={() => { void onKeluar(); }}>
            Keluar
          </button>
        </div>
        <div className="lihat" id="lihat-ringkasan" role="region" aria-label="Ringkasan">
          <div className="ring-filter">
            <label htmlFor="ring-bulan">Periode</label>
            <select id="ring-bulan" name="ring-bulan" defaultValue="semua">
              <option value="semua">Semua bulan</option>
            </select>
          </div>

          <section className="hero" aria-labelledby="hero-judul">
            <div className="hero-kiri">
              <p className="hero-salam" id="hero-salam">Selamat siang</p>
              <h2 id="hero-judul" className="hero-label">Saldo Anda</h2>
              <p className="hero-balance" id="hero-saldo" aria-hidden="true"><span className="rp" aria-hidden="true">Rp</span></p>
              <span className="visually-hidden" id="saldo-sr">Rp0</span>
              <p className="hero-ket" id="hero-ket">total sepanjang waktu</p>
              <p className="hero-tagline">Saldo, anggaran, dan tujuan tabungan <strong>dihitung ulang setiap ada catatan baru</strong>.</p>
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

          <div className="dash">
            <section className="panel" aria-labelledby="grafik-judul">
              <h2 id="grafik-judul">Aliran Saldo</h2>
              <p className="muted">Saldo berjalan sampai hari terakhir yang tercatat. Arahkan kursor atau ketuk titiknya untuk melihat detail hari.</p>
              <div className="grafik-wrap" id="grafik-body"></div>
              <div id="grafik-kosong" className="grafik-kosong" hidden>
                <p id="grafik-kosong-teks" className="muted">Belum cukup data untuk menggambar grafik pada periode ini.</p>
                <div className="empty-aksi-row">
                  <button type="button" id="btn-kosong-catat" className="btn-stamp">Catat Transaksi Pertama</button>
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
              <span className="sehat-status" id="sehat-status" data-status="kosong">
                <span className="sehat-status-titik" aria-hidden="true"></span>
                <span id="sehat-status-teks">Data belum lengkap</span>
              </span>
            </div>

            <div className="sehat-bento">
              <div className="sehat-hero">
                <p className="sehat-sebut">Skor</p>
                <p className="sehat-skor">
                  <span className="sehat-skor-angka" id="sehat-skor">—</span>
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
                <p className="sehat-hero-ket">4 pilar · 25 poin per pilar</p>
              </div>

              <div className="sehat-grid">
                <article className="sehat-kartu sehat-kartu--pilih">
                  <div className="sehat-kartu-atas">
                    <h3 className="sehat-kartu-nama">
                      <span className="sehat-titik" id="sehat-titik-darurat" data-status="buruk" aria-hidden="true"></span>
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
                    <span aria-hidden="true">→</span>
                  </button>
                </article>

                <article className="sehat-kartu">
                  <div className="sehat-kartu-atas">
                    <h3 className="sehat-kartu-nama">
                      <span className="sehat-titik" id="sehat-titik-cicilan" data-status="sedang" aria-hidden="true"></span>
                      Beban Cicilan
                    </h3>
                    <p className="sehat-kartu-nilai">
                      <strong id="sehat-nilai-cicilan">12</strong>
                      <span className="sehat-kartu-maks" aria-hidden="true">/25</span>
                      <span className="visually-hidden"> dari 25</span>
                    </p>
                  </div>
                  <p className="sehat-kartu-ket" id="sehat-ket-cicilan">Belum ada cicilan</p>
                </article>

                <article className="sehat-kartu">
                  <div className="sehat-kartu-atas">
                    <h3 className="sehat-kartu-nama">
                      <span className="sehat-titik" id="sehat-titik-sisa" data-status="buruk" aria-hidden="true"></span>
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
                      <span className="sehat-titik" id="sehat-titik-anggaran" data-status="sedang" aria-hidden="true"></span>
                      Disiplin Anggaran
                    </h3>
                    <p className="sehat-kartu-nilai">
                      <strong id="sehat-nilai-anggaran">12</strong>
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
                    <span aria-hidden="true">→</span>
                  </button>
                </article>
              </div>
            </div>

            <div className="sehat-kaki">
              <p className="sehat-saran" id="sehat-saran">Catat pengeluaran dan atur anggaran per kategori agar skor terisi.</p>
              <button type="button" className="btn-stamp sehat-aksi" id="sehat-aksi">
                <span id="sehat-aksi-teks">Catat Pengeluaran</span>
                <span aria-hidden="true">→</span>
              </button>
            </div>
          </section>
        </div>

        <div className="lihat" id="lihat-transaksi" role="region" aria-label="Transaksi" hidden>
          <section className="panel" aria-labelledby="riwayat-judul">
            <h2 id="riwayat-judul">Buku Transaksi</h2>
            <p className="muted">Setiap catatan tercetak di sini, yang terbaru di baris atas.</p>

            <search>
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
                <button type="button" id="btn-csv">Unduh CSV</button>
                <button type="button" id="btn-backup">Backup JSON</button>
                <button type="button" id="btn-impor">Impor JSON</button>
                <input type="file" id="impor-json" accept=".json,application/json" hidden aria-hidden="true" tabIndex={-1} />
              </form>
            </search>

            <div className="table-wrapper" role="region" aria-labelledby="tabel-caption" tabIndex={0}>
              <table>
                <caption id="tabel-caption">Daftar transaksi keuangan Anda</caption>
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
            <h2 id="kategori-judul">Ke Mana Uang Pergi</h2>
            <p className="muted">Pengeluaran bulan terpilih, dari yang terbesar.</p>
            <ul className="cat-list" id="daftar-kategori"></ul>
            <div id="kategori-kosong" className="empty-state" hidden>
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <path d="M12 3a9 9 0 1 0 9 9h-9V3Z" />
                <path d="M14 3v7h7a7 7 0 0 0-7-7Z" />
              </svg>
              <p>Belum ada pengeluaran bulan ini. Begitu ada catatan, kategori terbesar langsung tampil di sini.</p>
              <div className="empty-aksi-row">
                <button type="button" id="btn-kat-anggaran" className="btn-stamp">Atur Anggaran</button>
                <button type="button" id="btn-kat-catat" className="btn-line">Catat Pengeluaran</button>
              </div>
            </div>
            <button type="button" id="btn-anggaran" className="btn-kecil">Atur anggaran per kategori</button>
          </section>
        </div>

        <div className="lihat" id="lihat-tujuan" role="region" aria-label="Tujuan keuangan" hidden>
          <section className="panel" aria-labelledby="tujuan-judul">
            <div className="panel-kepala">
              <div>
                <h2 id="tujuan-judul">Tujuan Keuangan</h2>
                <p className="muted">Dana darurat, pendidikan, rumah. Satu tujuan satu baris, isi setorannya kapan pun sempat.</p>
              </div>
              <button type="button" id="btn-tujuan-baru" className="btn-stamp">+ Tujuan Baru</button>
            </div>
            <ul className="tujuan-list" id="daftar-tujuan"></ul>
            <div id="tujuan-kosong" className="empty-state" hidden>
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <circle cx="12" cy="12" r="8" />
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v4M12 18v4M2 12h4M18 12h4" />
              </svg>
              <p>Belum ada tujuan. Mulai dari dana darurat: enam kali pengeluaran bulanan Anda.</p>
              <div className="empty-aksi-row">
                <button type="button" id="btn-tujuan-kosong" className="btn-stamp">Buat Tujuan Pertama</button>
              </div>
            </div>
          </section>
        </div>

        <div className="lihat" id="lihat-kekayaan" role="region" aria-label="Kekayaan bersih" hidden>
          <section className="panel networth" aria-labelledby="kekayaan-judul">
            <p className="hero-label" id="kekayaan-judul">Kekayaan bersih</p>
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
                  <p className="muted">Yang Anda miliki: tabungan, investasi, kendaraan.</p>
                </div>
                <button type="button" id="btn-aset-baru" className="btn-kecil">+ Aset</button>
              </div>
              <ul className="kekayaan-list" id="daftar-aset"></ul>
              <p id="aset-kosong" className="empty-state" hidden>Belum ada aset tercatat.</p>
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
              <p id="utang-kosong" className="empty-state" hidden>Belum ada utang tercatat. Pertahankan.</p>
              <p className="kekayaan-total">Total utang <strong id="total-utang">Rp0</strong></p>
              <p className="muted" id="cicilan-ket">Cicilan per bulan Rp0.</p>
            </section>
          </div>
        </div>

      </main>

      <nav className="nav-main" aria-label="Navigasi utama">
        <ul>
          <li aria-hidden="true"><span className="nav-indikator"></span></li>
          <li><a href="#ringkasan" aria-current="page">
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 3 3 10v11h6v-7h6v7h6V10Z"/></svg>
            <span>Ringkasan</span>
          </a></li>
          <li><a href="#transaksi">
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 6h16v2H4zm0 5h16v2H4zm0 5h10v2H4z"/></svg>
            <span>Transaksi</span>
          </a></li>
          <li><a href="#anggaran">
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 3a9 9 0 1 0 9 9h-9Z"/><path d="M14 3v7h7a7 7 0 0 0-7-7Z" opacity=".55"/></svg>
            <span>Anggaran</span>
          </a></li>
          <li><a href="#tujuan">
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm0 4a6 6 0 1 1 0 12 6 6 0 0 1 0-12Zm0 4a2 2 0 1 1 0 4 2 2 0 0 1 0-4Z"/></svg>
            <span>Tujuan</span>
          </a></li>
          <li><a href="#kekayaan">
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M3 20h18v2H3Zm2-2h3V9H5Zm5 0h3V5h-3Zm5 0h3v-7h-3Z"/></svg>
            <span>Aset</span>
          </a></li>
        </ul>
      </nav>

      <footer className="site">
        <div className="wrap footer-inner">
          <p>Kelola Uang, buku tabungan digital Anda. Data tersimpan di akun Anda dan disinkronkan antar perangkat.</p>
          <p>Huruf: Inter untuk teks, judul, dan angka.</p>
          <p><a href="/privasi">Kebijakan Privasi</a> · <a href="/syarat">Ketentuan Layanan</a> · <a href="https://github.com/puntoalwan/kelola-uang">Kode di GitHub</a></p>
        </div>
      </footer>

      <dialog id="dialog-form" aria-labelledby="judul-form">
        <form id="form-transaksi" noValidate>
          <h2 id="judul-form">Catat Transaksi</h2>
          <p className="muted" id="desk-form">Isi detail uang yang masuk atau keluar.</p>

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
            <select id="f-akun" name="akun" defaultValue="Tunai">
              <option value="Tunai">Tunai</option>
              <option value="Bank">Bank</option>
              <option value="E-Wallet">E-Wallet</option>
            </select>
          </div>

          <div className="form-grid" id="field-transfer" hidden>
            <div className="field">
              <label htmlFor="f-dari">Dari akun</label>
              <select id="f-dari" name="dari" defaultValue="Tunai">
                <option value="Tunai">Tunai</option>
                <option value="Bank">Bank</option>
                <option value="E-Wallet">E-Wallet</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="f-ke">Ke akun</label>
              <select id="f-ke" name="ke" defaultValue="Bank">
                <option value="Tunai">Tunai</option>
                <option value="Bank">Bank</option>
                <option value="E-Wallet">E-Wallet</option>
              </select>
            </div>
          </div>

          <div className="dialog-actions">
            <button type="button" id="btn-batal" className="btn-ghost">Batal</button>
            <button type="submit" id="btn-simpan" className="btn-stamp">Simpan Transaksi</button>
          </div>
        </form>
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
          <p className="muted" id="ket-dialog-setor">Masukkan jumlah yang Anda sisihkan sekarang.</p>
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

      <div id="toast" className="toast" role="status" aria-live="polite"></div>
    </>
  );
}
