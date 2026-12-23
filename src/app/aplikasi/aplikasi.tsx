'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import type { Session } from '@supabase/supabase-js';
import ThemeToggle from '@/components/theme-toggle';
import { ambilSupabase, supabaseSiap } from '@/lib/supabase';
import { sedangResetSandi } from '@/lib/auth-flow';
import './aplikasi.css';
import { hentikanDanAmankan, kirimPaket } from './logic/sinkron';
import AuthPanel from './auth-panel';

// Dasbor (logika buku, dialog, tabel) dipisah ke chunk sendiri dan baru diunduh
// setelah sesi ada. Pengunjung yang membuka halaman masuk tidak perlu mengurai
// atau menghidrasi kode dasbor.
const AplikasiInti = dynamic(() => import('./aplikasi-inti'), {
  ssr: false,
  loading: () => <KerangkaSesi />,
});

function namaDariSesi(s: Session | null | undefined): string {
  const v = s?.user?.user_metadata?.nama;
  return typeof v === 'string' ? v.trim().slice(0, 30) : '';
}

// Penanda "ada sesi" dipasang skrip inline di layout sebelum halaman dilukis.
// CSS memakai penanda ini untuk menyembunyikan form auth pada pengunjung yang
// sudah punya sesi, jadi form tetap bisa dirender statis tanpa berkedip.
function sesiSudahDitandai(): boolean {
  return document.documentElement.dataset.sesi === 'ada';
}

// Penanda harus ikut dilepas saat sesi berakhir, kalau tidak form auth tetap
// tersembunyi setelah pengguna keluar.
function tandaiSesi(ada: boolean): void {
  if (ada) document.documentElement.dataset.sesi = 'ada';
  else delete document.documentElement.dataset.sesi;
}

function KerangkaSesi() {
  return (
    <>
      <a className="skip-link" href="#konten-utama">Lewati ke konten utama</a>
      <header className="site">
        <div className="wrap site-inner site-inner--auth">
          <h1 className="brand"><span className="coin" aria-hidden="true">Rp</span> Kelola&nbsp;Uang</h1>
          <span className="spacer"></span>
          <ThemeToggle />
        </div>
      </header>
      <main id="konten-utama" className="wrap auth-wrap">
        <div className="kerangka-muat kerangka-muat--sesi" role="status" aria-busy="true">
          <span className="visually-hidden">Memeriksa sesi…</span>
          <div className="kerangka kerangka-auth" aria-hidden="true" />
        </div>
      </main>
    </>
  );
}

export default function Aplikasi() {
  // Mulai dari form auth (null) di server maupun klien supaya HTML statis sama
  // dengan render hidrasi. Jika penanda sesi ada, effect di bawah menggantinya
  // dengan kerangka muat sebelum pengguna sempat melihat form.
  const [sesi, setSesi] = useState<Session | null | undefined>(null);
  const [namaLokal, setNamaLokal] = useState<{ id: string; nama: string } | null>(null);
  const idPengguna = sesi?.user?.id || '';

  useEffect(function () {
    if (!supabaseSiap()) return;
    if (!sesiSudahDitandai()) {
      // Tidak ada sesi tersimpan: tidak perlu memuat paket Supabase sama sekali.
      // (setState dijalankan di microtask agar lolos aturan react-hooks.)
      void Promise.resolve().then(function () {
        setSesi((sebelumnya) => (sebelumnya === undefined ? null : sebelumnya));
      });
      return;
    }
    let aktif = true;
    let langganan: { subscription: { unsubscribe: () => void } } | undefined;
    void Promise.resolve().then(function () {
      setSesi(undefined);
    });
    // Unduh chunk dasbor bersamaan dengan paket Supabase supaya setelah sesi
    // terverifikasi tidak ada tahap unduh tambahan.
    void import('./aplikasi-inti');
    void ambilSupabase().then(function (sb) {
      if (!aktif) return;
      if (!sb) {
        setSesi(null);
        tandaiSesi(false);
        return;
      }
      sb.auth
        .getSession()
        .then(function ({ data }) {
          if (!aktif) return;
          setSesi(data.session);
          tandaiSesi(Boolean(data.session));
        })
        .catch(function () {
          if (!aktif) return;
          setSesi(null);
          tandaiSesi(false);
        });
      const { data } = sb.auth.onAuthStateChange(function (_event, s) {
        if (sedangResetSandi()) return;
        tandaiSesi(Boolean(s));
        setSesi(s);
      });
      langganan = data;
      if (!aktif) langganan.subscription.unsubscribe();
    });
    return function () {
      aktif = false;
      langganan?.subscription.unsubscribe();
    };
  }, []);

  // Keluar harus seketika. Menunggu jaringan di depan tombol membuat menu
  // terlihat tidak bereaksi saat koneksi lambat atau offline, dan signOut()
  // bawaan Supabase memakai scope global yang hanya menandatangani sesi lokal
  // setelah server menjawab. Karena itu urutannya: lepas sesi perangkat dulu
  // (scope local), baru urus server di latar belakang.
  function keluar(): void {
    tandaiSesi(false);
    setSesi(null);
    // Data perangkat diamankan lalu dilepas seketika; pengiriman snapshot
    // terakhir berjalan di latar belakang agar tombol tidak terasa macet.
    const aman = hentikanDanAmankan();
    void (async function () {
      if (aman) {
        try {
          await kirimPaket(aman.userId, aman.paket);
        } catch {
          /* Snapshot gagal terkirim; sesi perangkat tetap sudah dilepas. */
        }
      }
      const sb = await ambilSupabase();
      if (sb) {
        try {
          await sb.auth.signOut({ scope: 'local' });
        } catch {
          /* Sesi perangkat sudah dilepas lewat setSesi. */
        }
      }
    })();
  }

  if (sesi === undefined) {
    return <KerangkaSesi />;
  }

  if (!sesi) {
    return (
      <>
        <a className="skip-link" href="#konten-utama">Lewati ke konten utama</a>
        <header className="site">
          <div className="wrap site-inner site-inner--auth">
            <h1 className="brand"><span className="coin" aria-hidden="true">Rp</span> Kelola&nbsp;Uang</h1>
            <span className="spacer"></span>
            <ThemeToggle />
          </div>
        </header>
        <AuthPanel onSelesai={function (s) {
          tandaiSesi(true);
          setSesi(s);
        }} />
        <footer className="site footer-auth">
          <div className="wrap footer-inner">
            <p>Catatan keuanganmu tersimpan di akunmu.</p>
            <p><a href="/privasi">Kebijakan Privasi</a> · <a href="/syarat">Ketentuan Layanan</a></p>
          </div>
        </footer>
      </>
    );
  }

  const nama = namaLokal && namaLokal.id === idPengguna ? namaLokal.nama : namaDariSesi(sesi);

  return (
    <AplikasiInti
      key={sesi.user.id}
      userId={sesi.user.id}
      email={sesi.user.email || 'Akunmu'}
      nama={nama}
      onNamaBerubah={(baru) => setNamaLokal({ id: idPengguna, nama: baru })}
      onKeluar={keluar}
    />
  );
}
