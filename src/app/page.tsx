import type { Metadata } from "next";
import Link from "next/link";
import ThemeToggle from "@/components/theme-toggle";
import Demo from "./demo";
import NavIndikator from "./nav-indikator";
import "./page.css";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

// JSON-LD schema.org WebApplication, isi sama seperti index.html.
const jsonLd = JSON.stringify({
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "Kelola Uang",
  url: "https://kelola-uang-eta.vercel.app/",
  applicationCategory: "FinanceApplication",
  operatingSystem: "Web",
  inLanguage: "id",
  description:
    "Buku tabungan digital untuk mencatat pemasukan dan pengeluaran harian. Data tersimpan di akun pengguna dan sinkron antar perangkat.",
});

export default function Beranda() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd }}
      />
      <a className="skip-link" href="#isi">
        Lewati ke konten utama
      </a>

      <header className="site">
        <div className="wrap site-inner">
          <Link href="/" className="brand">
            <span className="coin" aria-hidden="true">
              Rp
            </span>{" "}
            Kelola&nbsp;Uang
          </Link>
          <span className="spacer"></span>
          <ThemeToggle />
          <Link className="btn-stamp" href="/aplikasi">
            Buka aplikasi
          </Link>
        </div>
      </header>

      <main id="isi" className="wrap">
        <section className="hero" aria-labelledby="hero-judul">
          <div>
            <h1 id="hero-judul">
              Catat pengeluaran, lihat sisa uang bulan ini
            </h1>
            <p className="sub">
              Catat pemasukan dan pengeluaran; datanya tersimpan di akunmu dan
              terbuka di ponsel maupun laptop.
            </p>
            <div className="hero-cta">
              <Link className="btn-stamp" href="/aplikasi">
                Mulai catat gratis
              </Link>
              <a className="btn-link" href="#fitur">
                Lihat isi bukunya
              </a>
            </div>
          </div>

          {/* Demo buku tabungan interaktif (client component) */}
          <Demo />
        </section>

        <ul className="janji" aria-label="Ketentuan produk">
          <li>Gratis, dengan akun</li>
          <li>Sinkron antar perangkat</li>
          <li>Tanpa iklan dan pelacak</li>
        </ul>

        <section className="masalah" aria-labelledby="masalah-judul">
          <h2 id="masalah-judul">
            Uang sering habis sebelum terlihat
          </h2>
          <p>
            Kopi harian, langganan lupa dibatalkan, belanja dadakan. Semua
            lolos tanpa catatan.
          </p>
          <p className="kecil">
            Buku tabungan membuat tiap rupiah terlihat.
          </p>
        </section>

        <section id="fitur" aria-labelledby="fitur-judul">
          <h2 id="fitur-judul">Isi bukunya</h2>
          <p className="lead">Lima bagian.</p>
          <div className="fitur-grid">
            <article className="fitur utama">
              <span className="nomor" aria-hidden="true">
                01
              </span>
              <div>
                <h3>Saldo yang bergulir</h3>
                <p>Saldo bergulir per digit.</p>
              </div>
            </article>
            <article className="fitur">
              <span className="nomor" aria-hidden="true">
                02
              </span>
              <div>
                <h3>Buku besar harian</h3>
                <p>Transaksi per tanggal, neto harian.</p>
              </div>
            </article>
            <article className="fitur">
              <span className="nomor" aria-hidden="true">
                03
              </span>
              <div>
                <h3>Anggaran kategori</h3>
                <p>Batas bulanan per kategori.</p>
              </div>
            </article>
            <article className="fitur">
              <span className="nomor" aria-hidden="true">
                04
              </span>
              <div>
                <h3>Tujuan tabungan</h3>
                <p>Target dan setoran bulanan.</p>
              </div>
            </article>
            <article className="fitur">
              <span className="nomor" aria-hidden="true">
                05
              </span>
              <div>
                <h3>Aset dan CSV</h3>
                <p>Kekayaan bersih dan CSV.</p>
              </div>
            </article>
          </div>
        </section>

        <section id="langkah" aria-labelledby="langkah-judul">
          <h2 id="langkah-judul">Tiga langkah pertama</h2>
          <p className="lead">Daftar dengan email dan kode OTP.</p>
          <ol className="langkah-list">
            <li className="langkah">
              <span className="n" aria-hidden="true">
                1
              </span>
              <div>
                <strong>Buat akun</strong>
                <span>Verifikasi kode OTP lewat email.</span>
              </div>
            </li>
            <li className="langkah">
              <span className="n" aria-hidden="true">
                2
              </span>
              <div>
                <strong>Catat transaksi</strong>
                <span>Isi jumlah, keterangan, kategori, tanggal.</span>
              </div>
            </li>
            <li className="langkah">
              <span className="n" aria-hidden="true">
                3
              </span>
              <div>
                <strong>Periksa ringkasan</strong>
                <span>Saldo, grafik, dan skor ikut diperbarui.</span>
              </div>
            </li>
          </ol>
        </section>

        <section id="faq" aria-labelledby="faq-judul">
          <h2 id="faq-judul">Yang sering ditanyakan</h2>
          <div className="faq">
            <details>
              <summary>Apakah gratis?</summary>
              <p>Ya, tanpa iklan dan fitur berbayar.</p>
            </details>
            <details>
              <summary>Di mana data disimpan?</summary>
              <p>Di akun Supabase kamu, sinkron antar perangkat.</p>
            </details>
            <details>
              <summary>Perlu dipasang?</summary>
              <p>
                Tidak. Buka di browser; pasang opsional lewat menu browser.
              </p>
            </details>
            <details>
              <summary>Cara menghapus data?</summary>
              <p>
                Hapus transaksi atau keluar akun. Untuk hapus akun, hubungi
                pengelola lewat issue GitHub.
              </p>
            </details>
          </div>
        </section>

        <section aria-labelledby="cta-judul">
          <div className="cta-akhir">
            <div>
              <h2 id="cta-judul">Bukumu masih kosong</h2>
              <p>Mulai dari satu catatan hari ini.</p>
            </div>
            <Link className="btn-stamp" href="/aplikasi">
              Mulai catat
            </Link>
          </div>
        </section>
      </main>

      {/* Navigasi bawah + scroll-spy (client component) */}
      <NavIndikator />

      <footer className="site">
        <div className="wrap">
          <nav className="footer-links" aria-label="Tautan informasi">
            <Link href="/privasi">Kebijakan Privasi</Link>
            <Link href="/syarat">Ketentuan Layanan</Link>
          </nav>
          <p>
            Kelola Uang. Data di akunmu, sinkron antar perangkat.
          </p>
        </div>
      </footer>
    </>
  );
}
