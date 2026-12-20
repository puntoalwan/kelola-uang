import Link from "next/link";
import ThemeToggle from "@/components/theme-toggle";
import Demo from "./demo";
import NavIndikator from "./nav-indikator";
import "./page.css";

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
    "Buku tabungan digital untuk mencatat pemasukan dan pengeluaran harian. Data tersimpan di browser pengguna.",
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
              Catat pengeluaran, lihat saldo dan sisa anggaran bulan ini
            </h1>
            <p className="sub">
              Catat pemasukan, pengeluaran, anggaran, dan tujuan tabungan
              langsung di browser Anda tanpa akun, server, atau iklan.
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
          <li>Gratis, tanpa akun</li>
          <li>Data tinggal di browser ini</li>
          <li>Tanpa iklan dan pelacak</li>
        </ul>

        <section className="masalah" aria-labelledby="masalah-judul">
          <h2 id="masalah-judul">
            Uang sering habis sebelum sempat terlihat
          </h2>
          <p>
            Kopi harian, langganan yang lupa dibatalkan, belanja dadakan.
            Semuanya lolos tanpa jejak kalau tidak dicatat.
          </p>
          <p className="kecil">
            Buku tabungan memberi setiap rupiah tempat untuk terlihat. Saldo,
            riwayat, dan sisa anggaran tersusun di satu halaman.
          </p>
        </section>

        <section id="fitur" aria-labelledby="fitur-judul">
          <h2 id="fitur-judul">Isi bukunya</h2>
          <p className="lead">
            Lima bagian yang dipakai setiap hari untuk mencatat dan memeriksa
            uang Anda.
          </p>
          <div className="fitur-grid">
            <article className="fitur utama">
              <span className="nomor" aria-hidden="true">
                01
              </span>
              <div>
                <h3>Saldo yang bergulir</h3>
                <p>
                  Saldo utama menggulir per digit setiap kali ada catatan baru.
                  Pemasukan dan pengeluaran bulan ini ditampilkan di
                  sampingnya, lengkap dengan perbandingan bulan lalu.
                </p>
              </div>
            </article>
            <article className="fitur">
              <span className="nomor" aria-hidden="true">
                02
              </span>
              <div>
                <h3>Buku besar per hari</h3>
                <p>
                  Transaksi dikelompokkan per tanggal dengan neto harian,
                  seperti baris buku tabungan bank.
                </p>
              </div>
            </article>
            <article className="fitur">
              <span className="nomor" aria-hidden="true">
                03
              </span>
              <div>
                <h3>Anggaran per kategori</h3>
                <p>
                  Pasang batas bulanan untuk tiap kategori. Aplikasi menandai
                  kategori yang lewat anggaran dan menghitung sisanya.
                </p>
              </div>
            </article>
            <article className="fitur">
              <span className="nomor" aria-hidden="true">
                04
              </span>
              <div>
                <h3>Tujuan tabungan</h3>
                <p>
                  Catat target dan setoran. Progres, sisa nominal, dan setoran
                  bulanan yang dibutuhkan tampil di halaman yang sama.
                </p>
              </div>
            </article>
            <article className="fitur">
              <span className="nomor" aria-hidden="true">
                05
              </span>
              <div>
                <h3>Aset, utang, dan CSV</h3>
                <p>
                  Hitung kekayaan bersih dan skor kesehatan finansial dari data
                  Anda. Unduh transaksi terfilter sebagai CSV ber-BOM untuk
                  Excel atau Google Sheets.
                </p>
              </div>
            </article>
          </div>
        </section>

        <section id="langkah" aria-labelledby="langkah-judul">
          <h2 id="langkah-judul">Tiga langkah pertama</h2>
          <p className="lead">
            Tanpa pendaftaran dan tanpa tutorial. Buku langsung siap ditulis.
          </p>
          <ol className="langkah-list">
            <li className="langkah">
              <span className="n" aria-hidden="true">
                1
              </span>
              <div>
                <strong>Buka di browser</strong>
                <span>
                  Di ponsel maupun komputer, tanpa memasang apa pun. Aplikasi
                  juga bisa dipasang sebagai PWA.
                </span>
              </div>
            </li>
            <li className="langkah">
              <span className="n" aria-hidden="true">
                2
              </span>
              <div>
                <strong>Catat transaksi pertama</strong>
                <span>
                  Isi jumlah, keterangan, kategori, dan tanggal. Tekan Simpan
                  Transaksi.
                </span>
              </div>
            </li>
            <li className="langkah">
              <span className="n" aria-hidden="true">
                3
              </span>
              <div>
                <strong>Periksa ringkasan</strong>
                <span>
                  Saldo, grafik aliran, tren enam bulan, dan skor kesehatan
                  finansial ikut diperbarui.
                </span>
              </div>
            </li>
          </ol>
        </section>

        <section id="faq" aria-labelledby="faq-judul">
          <h2 id="faq-judul">Yang sering ditanyakan</h2>
          <div className="faq">
            <details>
              <summary>Apakah benar-benar gratis?</summary>
              <p>
                Ya. Tidak ada langganan, tidak ada fitur berbayar, dan tidak
                ada iklan.
              </p>
            </details>
            <details>
              <summary>Ke mana data saya disimpan?</summary>
              <p>
                Di penyimpanan lokal browser pada perangkat Anda. Tidak ada
                server, tidak ada akun, dan tidak ada data yang dikirim ke mana
                pun.
              </p>
            </details>
            <details>
              <summary>Apakah perlu memasang aplikasi?</summary>
              <p>
                Tidak. Buka di browser, di ponsel maupun komputer, dan langsung
                bisa dipakai. Pemasangan opsional lewat menu browser.
              </p>
            </details>
            <details>
              <summary>
                Bagaimana cara memindahkan atau mencadangkan data?
              </summary>
              <p>
                Unduh CSV dari Buku Transaksi dengan filter yang Anda inginkan,
                lalu olah di Excel atau Google Sheets.
              </p>
            </details>
            <details>
              <summary>Bagaimana cara menghapus data?</summary>
              <p>
                Hapus transaksi satuan di aplikasi, atau bersihkan data situs
                ini dari pengaturan browser. Tidak ada salinan di server.
              </p>
            </details>
          </div>
        </section>

        <section aria-labelledby="cta-judul">
          <div className="cta-akhir">
            <div>
              <h2 id="cta-judul">
                Halaman pertama buku Anda masih kosong
              </h2>
              <p>
                Mulai dari satu catatan hari ini. Data langsung tersimpan di
                browser Anda.
              </p>
            </div>
            <Link className="btn-stamp" href="/aplikasi">
              Mulai catat gratis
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
            <a href="https://github.com/puntoalwan/kelola-uang">
              Kode di GitHub
            </a>
          </nav>
          <p>
            Kelola Uang, buku tabungan digital. Data tersimpan di browser dan
            tidak dikirim ke mana pun.
          </p>
          <p>Huruf: Plus Jakarta Sans dan IBM Plex Mono, disajikan dari situs ini.</p>
        </div>
      </footer>
    </>
  );
}
