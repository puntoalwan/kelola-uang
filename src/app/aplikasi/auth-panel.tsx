'use client';

import { useEffect, useRef, useState } from 'react';
import type { ClipboardEvent, FormEvent, KeyboardEvent, ReactNode, TouchEvent } from 'react';
import type { Session } from '@supabase/supabase-js';
import { ambilSupabase } from '@/lib/supabase';
import { tandaiResetSandi } from '@/lib/auth-flow';
import { samarkanEmail } from '@/lib/samarkan';

type Tahap = 'masuk' | 'daftar' | 'verifikasi' | 'lupa' | 'reset';

const PANJANG_OTP = 6;

interface Props {
  onSelesai: (sesi: Session) => void;
}

function pesanError(error: { message?: string; code?: string } | null | undefined): string {
  const m = (error?.message || '').toLowerCase();
  const code = error?.code || '';
  if (m.includes('invalid login credentials')) return 'Email atau password salah.';
  if (m.includes('email not confirmed')) return 'Email belum dikonfirmasi. Masukkan kode OTP yang dikirim ke emailmu.';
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

type TingkatSandi = 'lemah' | 'cukup' | 'kuat';

function ukurSandi(nilai: string): { tingkat: TingkatSandi; isi: number } | null {
  if (!nilai) return null;
  const panjang = nilai.length;
  const kelas = [/[a-z]/, /[A-Z]/, /[0-9]/, /[^A-Za-z0-9]/].filter(function (pola) {
    return pola.test(nilai);
  }).length;
  let poin = 0;
  if (panjang >= 8) poin++;
  if (panjang >= 12) poin++;
  if (kelas >= 2) poin++;
  if (kelas >= 3) poin++;
  if (kelas >= 4) poin++;
  if (poin <= 2) return { tingkat: 'lemah', isi: 1 };
  if (poin <= 4) return { tingkat: 'cukup', isi: 2 };
  return { tingkat: 'kuat', isi: 3 };
}

function IkonMata({ coret }: { coret?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M2 12c1.5-3.5 5-7 10-7s8.5 3.5 10 7c-1.5 3.5-5 7-10 7S3.5 15.5 2 12Z" />
      <circle cx="12" cy="12" r="3" />
      {coret && <path d="M4 4l16 16" />}
    </svg>
  );
}

function MeterSandi({ id, nilai }: { id: string; nilai: string }) {
  const hasil = ukurSandi(nilai);
  const tingkat = hasil?.tingkat || '';
  const isi = hasil?.isi || 0;
  return (
    <div className="sandi-ukur" data-tingkat={tingkat || undefined}>
      <div className="sandi-ukur-batang" aria-hidden="true">
        <span data-isi={isi >= 1 ? 'ya' : undefined} />
        <span data-isi={isi >= 2 ? 'ya' : undefined} />
        <span data-isi={isi >= 3 ? 'ya' : undefined} />
      </div>
      <p className="sandi-ukur-teks" id={id} aria-live="polite">
        {hasil ? (
          <>
            Kekuatan password:{' '}
            <strong key={tingkat} className="sandi-ukur-label">
              {tingkat}
            </strong>
          </>
        ) : (
          'Ketik password untuk menilai kekuatannya.'
        )}
      </p>
    </div>
  );
}

interface PropsSandi {
  id: string;
  name: string;
  label: string;
  autoComplete: string;
  value: string;
  onChange: (nilai: string) => void;
  minLength?: number;
  required?: boolean;
  hint?: string;
  ukur?: boolean;
  labelAksi?: ReactNode;
}

function SandiField({
  id,
  name,
  label,
  autoComplete,
  value,
  onChange,
  minLength,
  required,
  hint,
  ukur,
  labelAksi,
}: PropsSandi) {
  const [tampak, setTampak] = useState(false);
  const idUkur = id + '-ukur';
  return (
    <div className="field">
      <div className="sandi-label">
        <label htmlFor={id}>{label}</label>
        {labelAksi}
      </div>
      {hint && <span className="hint">{hint}</span>}
      <div className="sandi-wrap">
        <input
          id={id}
          name={name}
          type={tampak ? 'text' : 'password'}
          autoComplete={autoComplete}
          minLength={minLength}
          required={required}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          spellCheck={false}
          autoCapitalize="none"
          aria-describedby={ukur ? idUkur : undefined}
        />
        <button
          type="button"
          className="sandi-mata"
          aria-label={tampak ? 'Sembunyikan password' : 'Tampilkan password'}
          aria-pressed={tampak}
          aria-controls={id}
          title={tampak ? 'Sembunyikan password' : 'Tampilkan password'}
          onClick={() => setTampak((v) => !v)}
        >
          {tampak ? <IkonMata coret /> : <IkonMata />}
        </button>
      </div>
      {ukur && <MeterSandi id={idUkur} nilai={value} />}
    </div>
  );
}

interface PropsOtp {
  id: string;
  nilai: string;
  onUbah: (nilai: string) => void;
}

function OtpKotak({ id, nilai, onUbah }: PropsOtp) {
  const kotakRef = useRef<Array<HTMLInputElement | null>>([]);

  function fokusKe(i: number): void {
    const el = kotakRef.current[Math.max(0, Math.min(PANJANG_OTP - 1, i))];
    if (el) {
      el.focus();
      el.select();
    }
  }

  function isiDari(index: number, mentah: string): void {
    const angka = mentah.replace(/\D/g, '');
    if (!angka) {
      if (index < nilai.length) onUbah(nilai.slice(0, index) + nilai.slice(index + 1));
      return;
    }
    // Isi satu atau beberapa digit mulai kotak ini (ketik, autofill, atau tempel).
    // Indeks setelah digit terakhir selalu dirapatkan agar tidak melompati kotak kosong.
    const mulai = Math.min(index, nilai.length);
    const arr = nilai.padEnd(PANJANG_OTP, ' ').slice(0, PANJANG_OTP).split('');
    for (let i = 0; i < angka.length && mulai + i < PANJANG_OTP; i++) {
      arr[mulai + i] = angka[i];
    }
    const baru = arr.join('').replace(/\s+$/, '').replace(/ /g, '');
    onUbah(baru);
    const tujuan = index >= nilai.length
      ? Math.min(baru.length, PANJANG_OTP - 1)
      : Math.min(index + angka.length, PANJANG_OTP - 1);
    fokusKe(tujuan);
  }

  function tombol(e: KeyboardEvent<HTMLInputElement>, index: number): void {
    if (e.key === 'Backspace') {
      e.preventDefault();
      if (index < nilai.length) {
        onUbah(nilai.slice(0, index) + nilai.slice(index + 1));
        fokusKe(index);
      } else if (index > 0) {
        onUbah(nilai.slice(0, index - 1) + nilai.slice(index));
        fokusKe(index - 1);
      }
      return;
    }
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      fokusKe(index - 1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      fokusKe(index + 1);
    }
  }

  function tempel(e: ClipboardEvent<HTMLInputElement>, index: number): void {
    const angka = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, PANJANG_OTP);
    if (!angka) return;
    e.preventDefault();
    if (angka.length > 1 || index === 0) {
      onUbah(angka);
      fokusKe(angka.length >= PANJANG_OTP ? PANJANG_OTP - 1 : angka.length);
    } else {
      isiDari(index, angka);
    }
  }

  return (
    <div className="otp-kotak" role="group" aria-label="Kode OTP 6 digit">
      {Array.from({ length: PANJANG_OTP }, (_, i) => (
        <input
          key={i}
          ref={(el) => {
            kotakRef.current[i] = el;
          }}
          id={`${id}-${i}`}
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          maxLength={1}
          autoComplete={i === 0 ? 'one-time-code' : 'off'}
          enterKeyHint={i === PANJANG_OTP - 1 ? 'done' : 'next'}
          aria-label={`Digit ${i + 1} dari ${PANJANG_OTP}`}
          value={nilai[i] || ''}
          onChange={(e) => isiDari(i, e.target.value)}
          onKeyDown={(e) => tombol(e, i)}
          onPaste={(e) => tempel(e, i)}
          onFocus={(e) => e.target.select()}
        />
      ))}
    </div>
  );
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
    const sb = await ambilSupabase();
    if (!sb) {
      setError('Masuk belum dikonfigurasi. Hubungi pengelola situs.');
      return;
    }
    setSibuk(true);
    const { data, error: err } = await sb.auth.signInWithPassword({
      email: email.trim(),
      password: sandi,
    });
    setSibuk(false);
    if (err) {
      if ((err.message || '').toLowerCase().includes('email not confirmed')) {
        setEmailVerifikasi(email.trim());
        pindah('verifikasi');
        void sb.auth.resend({ type: 'signup', email: email.trim() });
        setInfo('Kode OTP baru sudah dikirim ke ' + samarkanEmail(email.trim()) + '.');
        return;
      }
      setError(pesanError(err));
      return;
    }
    if (data.session) onSelesai(data.session);
  }

  async function daftar(e: FormEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    setError('');
    setInfo('');
    const sb = await ambilSupabase();
    if (!sb) {
      setError('Pendaftaran belum dikonfigurasi. Hubungi pengelola situs.');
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
    const { data, error: err } = await sb.auth.signUp({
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
      onSelesai(data.session);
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
    setInfo('Kode OTP sudah dikirim ke ' + samarkanEmail(surel) + '.');
  }

  async function verifikasiDaftar(e: FormEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    setError('');
    const sb = await ambilSupabase();
    if (!sb) return;
    setSibuk(true);
    const { data, error: err } = await sb.auth.verifyOtp({
      email: emailVerifikasi,
      token: otpDaftar.slice(0, PANJANG_OTP),
      type: 'signup',
    });
    setSibuk(false);
    if (err) {
      setError(pesanError(err));
      return;
    }
    if (data.session) onSelesai(data.session);
  }

  async function kirimUlangDaftar(): Promise<void> {
    const sb = await ambilSupabase();
    if (!sb) return;
    setError('');
    setSibuk(true);
    const { error: err } = await sb.auth.resend({ type: 'signup', email: emailVerifikasi });
    setSibuk(false);
    if (err) setError(pesanError(err));
    else setInfo('Kode OTP baru sudah dikirim ke ' + samarkanEmail(emailVerifikasi) + '.');
  }

  async function lupa(e: FormEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    setError('');
    setInfo('');
    const sb = await ambilSupabase();
    if (!sb) return;
    setSibuk(true);
    const surel = emailLupa.trim();
    const { error: err } = await sb.auth.resetPasswordForEmail(surel);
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
    setInfo('Jika email terdaftar, kode OTP sudah dikirim ke ' + samarkanEmail(surel) + '.');
  }

  async function reset(e: FormEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    setError('');
    setInfo('');
    const sb = await ambilSupabase();
    if (!sb) return;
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
      const { data, error: err } = await sb.auth.verifyOtp({
        email: emailReset,
        token: otpReset.slice(0, PANJANG_OTP),
        type: 'recovery',
      });
      if (err || !data.session) {
        setError(pesanError(err));
        return;
      }
      const { error: errUpdate } = await sb.auth.updateUser({ password: sandiReset });
      if (errUpdate) {
        await sb.auth.signOut();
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
          {tahap === 'masuk' && 'Masuk ke buku keuanganmu'}
          {tahap === 'daftar' && 'Buat akun baru'}
          {tahap === 'verifikasi' && 'Konfirmasi email'}
          {tahap === 'lupa' && 'Lupa password'}
          {tahap === 'reset' && 'Atur password baru'}
        </h2>
        <p className="muted auth-sub">
          {tahap === 'masuk' && 'Catatanmu tersimpan di akun dan sinkron antar perangkat.'}
          {tahap === 'daftar' && 'Cukup nama panggilan, email, dan password. Kode verifikasi dikirim ke emailmu.'}
          {tahap === 'verifikasi' && 'Masukkan kode OTP dari email ' + samarkanEmail(emailVerifikasi) + '.'}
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
            <SandiField
              id="auth-sandi"
              name="password"
              label="Password"
              autoComplete="current-password"
              required
              value={sandi}
              onChange={setSandi}
              labelAksi={
                <button type="button" className="btn-link" onClick={() => pindah('lupa', 'kanan')}>
                  Lupa password?
                </button>
              }
            />
            <button type="submit" className="btn-stamp auth-submit" disabled={sibuk}>
              {sibuk ? 'Memproses…' : 'Masuk'}
            </button>
          </form>
        )}

        {tahap === 'daftar' && (
          <form onSubmit={daftar} className="auth-form">
            <div className="field">
              <label htmlFor="auth-nama-daftar">Nama panggilan</label>
              <span className="hint">Dipakai untuk menyapamu di halaman utama.</span>
              <input
                id="auth-nama-daftar"
                name="nama"
                type="text"
                autoComplete="nickname"
                maxLength={30}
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
            <SandiField
              id="auth-sandi-daftar"
              name="password"
              label="Password"
              hint="Minimal 8 karakter."
              autoComplete="new-password"
              minLength={8}
              required
              ukur
              value={sandiDaftar}
              onChange={setSandiDaftar}
            />
            <SandiField
              id="auth-sandi-daftar-ulang"
              name="password-ulang"
              label="Ulangi password"
              autoComplete="new-password"
              minLength={8}
              required
              value={sandiDaftarUlang}
              onChange={setSandiDaftarUlang}
            />
            <button type="submit" className="btn-stamp auth-submit" disabled={sibuk}>
              {sibuk ? 'Memproses…' : 'Daftar dan kirim OTP'}
            </button>
          </form>
        )}

        {tahap === 'verifikasi' && (
          <form onSubmit={verifikasiDaftar} className="auth-form">
            <div className="field">
              <label htmlFor="auth-otp-daftar-0">Kode OTP</label>
              <OtpKotak id="auth-otp-daftar" nilai={otpDaftar} onUbah={(v) => setOtpDaftar(v.replace(/\D/g, '').slice(0, PANJANG_OTP))} />
            </div>
            <button type="submit" className="btn-stamp auth-submit" disabled={sibuk || otpDaftar.length < PANJANG_OTP}>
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
              <label htmlFor="auth-otp-reset-0">Kode OTP</label>
              <OtpKotak id="auth-otp-reset" nilai={otpReset} onUbah={(v) => setOtpReset(v.replace(/\D/g, '').slice(0, PANJANG_OTP))} />
            </div>
            <SandiField
              id="auth-sandi-reset"
              name="password-baru"
              label="Password baru"
              hint="Minimal 8 karakter."
              autoComplete="new-password"
              minLength={8}
              required
              ukur
              value={sandiReset}
              onChange={setSandiReset}
            />
            <SandiField
              id="auth-sandi-reset-ulang"
              name="password-baru-ulang"
              label="Ulangi password baru"
              autoComplete="new-password"
              minLength={8}
              required
              value={sandiResetUlang}
              onChange={setSandiResetUlang}
            />
            <button type="submit" className="btn-stamp auth-submit" disabled={sibuk || otpReset.length < PANJANG_OTP}>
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
          {tahap === 'daftar' ? 'Dengan mendaftar' : 'Dengan masuk'}, kamu menyetujui{' '}
          <a href="/syarat">Ketentuan Layanan</a> dan{' '}
          <a href="/privasi">Kebijakan Privasi</a>.
        </p>
      </section>
    </main>
  );
}
