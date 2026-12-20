'use client';

import { useEffect, useRef, useState } from 'react';
import type { FormEvent, KeyboardEvent, TouchEvent } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import { tandaiResetSandi } from '@/lib/auth-flow';

type Tahap = 'masuk' | 'daftar' | 'verifikasi' | 'lupa' | 'reset';

interface Props {
  onSelesai: (sesi: Session) => void;
}

function pesanError(error: { message?: string; code?: string } | null | undefined): string {
  const m = (error?.message || '').toLowerCase();
  const code = error?.code || '';
  if (m.includes('invalid login credentials')) return 'Email atau password salah.';
  if (m.includes('email not confirmed')) return 'Email belum dikonfirmasi. Masukkan kode OTP yang dikirim ke email Anda.';
  if (m.includes('user already registered') || m.includes('already been registered'))
    return 'Email ini sudah terdaftar. Silakan masuk atau gunakan lupa password.';
  if (m.includes('password should be at least') || code === 'weak_password')
    return 'Password terlalu lemah. Gunakan minimal 8 karakter.';
  if (
    m.includes('invalid token') ||
    m.includes('token has expired') ||
    m.includes('otp') ||
    m.includes('invalid confirmation')
  )
    return 'Kode OTP salah atau sudah kedaluwarsa. Minta kode baru bila perlu.';
  if (m.includes('rate limit') || code.startsWith('over_'))
    return 'Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.';
  if (m.includes('invalid email') || m.includes('unable to validate email'))
    return 'Format email tidak valid.';
  if (m.includes('failed to fetch') || m.includes('network'))
    return 'Tidak dapat terhubung ke server. Periksa koneksi internet lalu coba lagi.';
  return error?.message || 'Terjadi kesalahan. Coba lagi.';
}

export default function AuthPanel({ onSelesai }: Props) {
  const [tahap, setTahap] = useState<Tahap>('masuk');
  const [sibuk, setSibuk] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const [email, setEmail] = useState('');
  const [sandi, setSandi] = useState('');

  const [namaDaftar, setNamaDaftar] = useState('');
  const [emailDaftar, setEmailDaftar] = useState('');
  const [sandiDaftar, setSandiDaftar] = useState('');
  const [sandiDaftarUlang, setSandiDaftarUlang] = useState('');

  const [emailVerifikasi, setEmailVerifikasi] = useState('');
  const [otpDaftar, setOtpDaftar] = useState('');

  const [emailLupa, setEmailLupa] = useState('');
  const [emailReset, setEmailReset] = useState('');
  const [otpReset, setOtpReset] = useState('');
  const [sandiReset, setSandiReset] = useState('');
  const [sandiResetUlang, setSandiResetUlang] = useState('');

  const [arah, setArah] = useState<'kanan' | 'kiri'>('kanan');
  const [tinggi, setTinggi] = useState<number | null>(null);
  const isiRef = useRef<HTMLDivElement | null>(null);
  const tabRef = useRef<Record<'masuk' | 'daftar', HTMLButtonElement | null>>({
    masuk: null,
    daftar: null,
  });
  const sentuhRef = useRef<{ x: number; y: number } | null>(null);

  // Tinggi kartu mengikuti konten yang aktif supaya perpindahan tab terasa mengalir.
  useEffect(function () {
    const el = isiRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(function () {
      setTinggi(el.offsetHeight + 12);
    });
    ro.observe(el);
    return function () {
      ro.disconnect();
    };
  }, [tahap]);

  function pindah(t: Tahap, arahBaru?: 'kanan' | 'kiri'): void {
    if (arahBaru) setArah(arahBaru);
    setTahap(t);
    setError('');
    setInfo('');
  }

  function pilihUtama(t: 'masuk' | 'daftar'): void {
    if (t === tahap) return;
    const urutan: Record<'masuk' | 'daftar', number> = { masuk: 0, daftar: 1 };
    const sekarang = tahap === 'daftar' ? 1 : 0;
    pindah(t, urutan[t] >= sekarang ? 'kanan' : 'kiri');
  }

  function tombolTab(e: KeyboardEvent<HTMLDivElement>): void {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    if (tahap !== 'masuk' && tahap !== 'daftar') return;
    e.preventDefault();
    const tujuan = tahap === 'masuk' ? 'daftar' : 'masuk';
    pilihUtama(tujuan);
    tabRef.current[tujuan]?.focus();
  }

  function mulaiSentuh(e: TouchEvent<HTMLDivElement>): void {
    if (tahap !== 'masuk' && tahap !== 'daftar') {
      sentuhRef.current = null;
      return;
    }
    const sasaran = e.target as HTMLElement | null;
    if (sasaran && sasaran.closest('input, textarea, select, button, a')) {
      sentuhRef.current = null;
      return;
    }
    const t = e.touches[0];
    sentuhRef.current = { x: t.clientX, y: t.clientY };
  }

  function akhirSentuh(e: TouchEvent<HTMLDivElement>): void {
    const awal = sentuhRef.current;
    sentuhRef.current = null;
    if (!awal || (tahap !== 'masuk' && tahap !== 'daftar')) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - awal.x;
    const dy = t.clientY - awal.y;
    if (Math.abs(dx) < 56 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    const tujuan = dx < 0 ? 'daftar' : 'masuk';
    pilihUtama(tujuan);
  }

  async function masuk(e: FormEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    setError('');
    setInfo('');
    if (!supabase) {
      setError('Login belum dikonfigurasi. Hubungi pengelola situs.');
      return;
    }
    setSibuk(true);
    const { error: err } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password: sandi,
    });
    setSibuk(false);
    if (err) {
      if ((err.message || '').toLowerCase().includes('email not confirmed')) {
        setEmailVerifikasi(email.trim());
        pindah('verifikasi');
        void supabase.auth.resend({ type: 'signup', email: email.trim() });
        setInfo('Kode OTP baru sudah dikirim ke ' + email.trim() + '.');
        return;
      }
      setError(pesanError(err));
    }
  }

  async function daftar(e: FormEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    setError('');
    setInfo('');
    if (!supabase) {
      setError('Login belum dikonfigurasi. Hubungi pengelola situs.');
      return;
    }
    const nama = namaDaftar.trim().replace(/\s+/g, ' ');
    if (!nama) {
      setError('Nama panggilan belum diisi.');
      return;
    }
    if (sandiDaftar.length < 8) {
      setError('Password minimal 8 karakter.');
      return;
    }
    if (sandiDaftar !== sandiDaftarUlang) {
      setError('Konfirmasi password belum sama.');
      return;
    }
    setSibuk(true);
    const surel = emailDaftar.trim();
    const { data, error: err } = await supabase.auth.signUp({
      email: surel,
      password: sandiDaftar,
      options: { data: { nama: nama.slice(0, 30) } },
    });
    setSibuk(false);
    if (err) {
      setError(pesanError(err));
      return;
    }
    if (data.session) {
      // Konfirmasi email nonaktif di Supabase: langsung masuk.
      return;
    }
    if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      // Supabase menyamarkan email yang sudah terdaftar demi keamanan.
      setError('Email ini sudah terdaftar. Silakan masuk atau gunakan lupa password.');
      return;
    }
    setEmailVerifikasi(surel);
    setOtpDaftar('');
    setTahap('verifikasi');
    setInfo('Kode OTP sudah dikirim ke ' + surel + '.');
  }

  async function verifikasiDaftar(e: FormEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    setError('');
    if (!supabase) return;
    setSibuk(true);
    const { error: err } = await supabase.auth.verifyOtp({
      email: emailVerifikasi,
      token: otpDaftar.trim(),
      type: 'signup',
    });
    setSibuk(false);
    if (err) setError(pesanError(err));
  }

  async function kirimUlangDaftar(): Promise<void> {
    if (!supabase) return;
    setError('');
    setSibuk(true);
    const { error: err } = await supabase.auth.resend({ type: 'signup', email: emailVerifikasi });
    setSibuk(false);
    if (err) setError(pesanError(err));
    else setInfo('Kode OTP baru sudah dikirim ke ' + emailVerifikasi + '.');
  }

  async function lupa(e: FormEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    setError('');
    setInfo('');
    if (!supabase) return;
    setSibuk(true);
    const surel = emailLupa.trim();
    const { error: err } = await supabase.auth.resetPasswordForEmail(surel);
    setSibuk(false);
    if (err) {
      setError(pesanError(err));
      return;
    }
    setEmailReset(surel);
    setOtpReset('');
    setSandiReset('');
    setSandiResetUlang('');
    setTahap('reset');
    setInfo('Jika email terdaftar, kode OTP sudah dikirim ke ' + surel + '.');
  }

  async function reset(e: FormEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    setError('');
    setInfo('');
    if (!supabase) return;
    if (sandiReset.length < 8) {
      setError('Password baru minimal 8 karakter.');
      return;
    }
    if (sandiReset !== sandiResetUlang) {
      setError('Konfirmasi password baru belum sama.');
      return;
    }
    setSibuk(true);
    tandaiResetSandi(true);
    try {
      const { data, error: err } = await supabase.auth.verifyOtp({
        email: emailReset,
        token: otpReset.trim(),
        type: 'recovery',
      });
      if (err || !data.session) {
        setError(pesanError(err));
        return;
      }
      const { error: errUpdate } = await supabase.auth.updateUser({ password: sandiReset });
      if (errUpdate) {
        await supabase.auth.signOut();
        setError(pesanError(errUpdate));
        return;
      }
      tandaiResetSandi(false);
      onSelesai(data.session);
    } catch {
      setError('Gagal mengubah password. Periksa koneksi lalu coba lagi.');
    } finally {
      tandaiResetSandi(false);
      setSibuk(false);
    }
  }

  return (
    <main id="konten-utama" className="wrap auth-wrap">
      <section className="auth-kartu" aria-labelledby="auth-judul">
        <p className="auth-label">Akun Kelola Uang</p>

        {(tahap === 'masuk' || tahap === 'daftar') && (
          <div
            className="auth-tabs"
            role="tablist"
            aria-label="Masuk atau daftar akun"
            onKeyDown={tombolTab}
          >
            <span className="auth-tabs-thumb" data-aktif={tahap} aria-hidden="true" />
            <button
              ref={(el) => {
                tabRef.current.masuk = el;
              }}
              type="button"
              role="tab"
              id="tab-masuk"
              className="auth-tab"
              aria-selected={tahap === 'masuk'}
              aria-controls="auth-panel"
              tabIndex={tahap === 'masuk' ? 0 : -1}
              onClick={() => pilihUtama('masuk')}
            >
              Masuk
            </button>
            <button
              ref={(el) => {
                tabRef.current.daftar = el;
              }}
              type="button"
              role="tab"
              id="tab-daftar"
              className="auth-tab"
              aria-selected={tahap === 'daftar'}
              aria-controls="auth-panel"
              tabIndex={tahap === 'daftar' ? 0 : -1}
              onClick={() => pilihUtama('daftar')}
            >
              Daftar
            </button>
          </div>
        )}

        <div
          className="auth-isi"
          style={tinggi !== null ? { blockSize: tinggi + 'px' } : undefined}
          onTouchStart={mulaiSentuh}
          onTouchEnd={akhirSentuh}
        >
          <div
            key={tahap}
            ref={isiRef}
            id="auth-panel"
            role="tabpanel"
            aria-labelledby={
              tahap === 'masuk' ? 'tab-masuk' : tahap === 'daftar' ? 'tab-daftar' : 'auth-judul'
            }
            className="auth-layar"
            data-arah={arah}
          >
        <h2 id="auth-judul" className="auth-judul">
          {tahap === 'masuk' && 'Masuk ke buku Anda'}
          {tahap === 'daftar' && 'Buat akun baru'}
          {tahap === 'verifikasi' && 'Konfirmasi email'}
          {tahap === 'lupa' && 'Lupa password'}
          {tahap === 'reset' && 'Atur password baru'}
        </h2>
        <p className="muted auth-sub">
          {tahap === 'masuk' && 'Data keuangan tersimpan di akun Anda dan sinkron antar perangkat.'}
          {tahap === 'daftar' && 'Cukup email dan password. Kode verifikasi dikirim ke email Anda.'}
          {tahap === 'verifikasi' && 'Masukkan kode OTP dari email ' + emailVerifikasi + '.'}
          {tahap === 'lupa' && 'Kami kirim kode OTP ke email untuk mengatur ulang password.'}
          {tahap === 'reset' && 'Masukkan kode OTP dari email lalu buat password baru (minimal 8 karakter).'}
        </p>

        <div className="auth-pesan" role="alert" aria-live="assertive">
          {error && <p className="auth-error">{error}</p>}
        </div>
        <div className="auth-pesan" role="status" aria-live="polite">
          {info && <p className="auth-info">{info}</p>}
        </div>

        {tahap === 'masuk' && (
          <form onSubmit={masuk} className="auth-form">
            <div className="field">
              <label htmlFor="auth-email">Email</label>
              <input
                id="auth-email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="nama@gmail.com"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="auth-sandi">Password</label>
              <input
                id="auth-sandi"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                value={sandi}
                onChange={(e) => setSandi(e.target.value)}
              />
            </div>
            <button type="submit" className="btn-stamp auth-submit" disabled={sibuk}>
              {sibuk ? 'Memproses…' : 'Masuk'}
            </button>
            <div className="auth-tautan auth-tautan--kanan">
              <button type="button" className="btn-link" onClick={() => pindah('lupa', 'kanan')}>
                Lupa password?
              </button>
            </div>
          </form>
        )}

        {tahap === 'daftar' && (
          <form onSubmit={daftar} className="auth-form">
            <div className="field">
              <label htmlFor="auth-nama-daftar">Nama panggilan</label>
              <span className="hint">Dipakai untuk menyapa Anda di halaman utama.</span>
              <input
                id="auth-nama-daftar"
                name="nama"
                type="text"
                autoComplete="nickname"
                maxLength={30}
                placeholder="mis. Alwan"
                required
                value={namaDaftar}
                onChange={(e) => setNamaDaftar(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="auth-email-daftar">Email</label>
              <input
                id="auth-email-daftar"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="nama@gmail.com"
                required
                value={emailDaftar}
                onChange={(e) => setEmailDaftar(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="auth-sandi-daftar">Password</label>
              <span className="hint">Minimal 8 karakter.</span>
              <input
                id="auth-sandi-daftar"
                name="password"
                type="password"
                autoComplete="new-password"
                minLength={8}
                required
                value={sandiDaftar}
                onChange={(e) => setSandiDaftar(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="auth-sandi-daftar-ulang">Ulangi password</label>
              <input
                id="auth-sandi-daftar-ulang"
                name="password-ulang"
                type="password"
                autoComplete="new-password"
                minLength={8}
                required
                value={sandiDaftarUlang}
                onChange={(e) => setSandiDaftarUlang(e.target.value)}
              />
            </div>
            <button type="submit" className="btn-stamp auth-submit" disabled={sibuk}>
              {sibuk ? 'Memproses…' : 'Daftar dan kirim OTP'}
            </button>
          </form>
        )}

        {tahap === 'verifikasi' && (
          <form onSubmit={verifikasiDaftar} className="auth-form">
            <div className="field">
              <label htmlFor="auth-otp-daftar">Kode OTP</label>
              <input
                id="auth-otp-daftar"
                name="otp"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{6,10}"
                maxLength={10}
                placeholder="Kode dari email"
                required
                value={otpDaftar}
                onChange={(e) => setOtpDaftar(e.target.value.replace(/\D/g, '').slice(0, 10))}
              />
            </div>
            <button type="submit" className="btn-stamp auth-submit" disabled={sibuk}>
              {sibuk ? 'Memverifikasi…' : 'Verifikasi email'}
            </button>
            <div className="auth-tautan">
              <button type="button" className="btn-link" onClick={kirimUlangDaftar} disabled={sibuk}>
                Kirim ulang kode
              </button>
              <button type="button" className="btn-link" onClick={() => pindah('masuk', 'kiri')}>
                Kembali ke masuk
              </button>
            </div>
          </form>
        )}

        {tahap === 'lupa' && (
          <form onSubmit={lupa} className="auth-form">
            <div className="field">
              <label htmlFor="auth-email-lupa">Email terdaftar</label>
              <input
                id="auth-email-lupa"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="nama@gmail.com"
                required
                value={emailLupa}
                onChange={(e) => setEmailLupa(e.target.value)}
              />
            </div>
            <button type="submit" className="btn-stamp auth-submit" disabled={sibuk}>
              {sibuk ? 'Mengirim…' : 'Kirim kode OTP'}
            </button>
            <div className="auth-tautan">
              <button type="button" className="btn-link" onClick={() => pindah('masuk', 'kiri')}>
                Kembali ke masuk
              </button>
            </div>
          </form>
        )}

        {tahap === 'reset' && (
          <form onSubmit={reset} className="auth-form">
            <div className="field">
              <label htmlFor="auth-otp-reset">Kode OTP</label>
              <input
                id="auth-otp-reset"
                name="otp"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{6,10}"
                maxLength={10}
                placeholder="Kode dari email"
                required
                value={otpReset}
                onChange={(e) => setOtpReset(e.target.value.replace(/\D/g, '').slice(0, 10))}
              />
            </div>
            <div className="field">
              <label htmlFor="auth-sandi-reset">Password baru</label>
              <span className="hint">Minimal 8 karakter.</span>
              <input
                id="auth-sandi-reset"
                name="password-baru"
                type="password"
                autoComplete="new-password"
                minLength={8}
                required
                value={sandiReset}
                onChange={(e) => setSandiReset(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="auth-sandi-reset-ulang">Ulangi password baru</label>
              <input
                id="auth-sandi-reset-ulang"
                name="password-baru-ulang"
                type="password"
                autoComplete="new-password"
                minLength={8}
                required
                value={sandiResetUlang}
                onChange={(e) => setSandiResetUlang(e.target.value)}
              />
            </div>
            <button type="submit" className="btn-stamp auth-submit" disabled={sibuk}>
              {sibuk ? 'Menyimpan…' : 'Simpan password baru'}
            </button>
            <div className="auth-tautan">
              <button
                type="button"
                className="btn-link"
                onClick={() => {
                  setEmailLupa(emailReset);
                  pindah('lupa', 'kiri');
                }}
              >
                Kirim ulang kode OTP
              </button>
              <button type="button" className="btn-link" onClick={() => pindah('masuk', 'kiri')}>
                Kembali ke masuk
              </button>
            </div>
          </form>
        )}
          </div>
        </div>

        <p className="auth-kaki muted">
          Dengan masuk, Anda menyetujui{' '}
          <a href="/syarat">Ketentuan Layanan</a> dan{' '}
          <a href="/privasi">Kebijakan Privasi</a>.
        </p>
      </section>
    </main>
  );
}
