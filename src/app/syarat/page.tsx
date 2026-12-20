import type { Metadata } from "next";
import Link from "next/link";
import ThemeToggle from "@/components/theme-toggle";
import "../legal.css";

export const metadata: Metadata = {
  title: "Ketentuan Layanan",
  description:
    "Ketentuan Layanan Kelola Uang: layanan gratis untuk pencatatan keuangan pribadi dengan akun, data tersimpan di akun dan sinkron antar perangkat.",
  alternates: { canonical: "/syarat" },
};

export default function HalamanSyarat() {
  return (
    <>
      <a className="skip-link" href="#isi">Lewati ke konten utama</a>
      <header className="site">
        <div className="wrap">
          <Link className="brand" href="/">
            <span className="coin" aria-hidden="true">Rp</span> Kelola&nbsp;Uang
          </Link>
          <span className="spacer"></span>
          <ThemeToggle />
          <Link className="kembali" href="/aplikasi">Buka aplikasi</Link>
        </div>
      </header>
      <main id="isi" className="wrap">
        <h1>Ketentuan Layanan</h1>
        <p className="diperbarui">Terakhir diperbarui: 20 Desember 2026</p>
        <p>Dengan memakai Kelola Uang, Anda menyetujui ketentuan di halaman ini. Ketentuan ditulis singkat agar mudah dipahami.</p>

        <h2>Layanan</h2>
        <p>Kelola Uang adalah aplikasi web gratis untuk mencatat pemasukan, pengeluaran, anggaran, tujuan tabungan, aset, dan utang pribadi. Akun diperlukan untuk menyimpan dan menyinkronkan data; tidak ada biaya langganan.</p>

        <h2>Akun dan keamanan</h2>
        <ul>
          <li>Anda bertanggung jawab menjaga kerahasiaan password dan kode OTP email Anda.</li>
          <li>Gunakan alamat email yang Anda kuasai agar bisa menerima kode verifikasi dan reset password.</li>
          <li>Segera ganti password melalui menu lupa password bila menduga akun Anda diakses orang lain.</li>
        </ul>

        <h2>Informasi keuangan</h2>
        <p>Angka, skor kesehatan finansial, dan saran di aplikasi dihitung dari data yang Anda masukkan. Hasilnya bersifat informasi umum untuk membantu mencatat kebiasaan keuangan, bukan nasihat keuangan, investasi, pajak, atau hukum yang disesuaikan dengan keadaan Anda.</p>

        <h2>Data dan cadangan</h2>
        <ul>
          <li>Data keuangan disimpan di akun Anda di database Supabase dan disinkronkan ke browser yang Anda pakai.</li>
          <li>Akses internet diperlukan untuk masuk dan sinkronisasi; salinan lokal di browser dapat dipakai saat koneksi terputus sementara.</li>
          <li>Anda dapat mengunduh data lewat tombol Unduh CSV atau Backup JSON. Simpan cadangan berkala untuk berjaga-jaga.</li>
          <li>Untuk menghapus akun beserta seluruh datanya, hubungi pengelola lewat issue GitHub.</li>
        </ul>

        <h2>Penggunaan yang wajar</h2>
        <p>Anda setuju untuk tidak mengganggu ketersediaan situs, menyisipkan kode berbahaya, atau memakai situs untuk kegiatan yang melanggar hukum yang berlaku.</p>

        <h2>Perubahan dan ketersediaan</h2>
        <p>Fitur dapat diperbaiki, diubah, atau dihentikan kapan saja. Situs disediakan sebagaimana adanya, tanpa jaminan bahwa layanan akan selalu bebas gangguan atau kesalahan.</p>

        <h2>Batas tanggung jawab</h2>
        <p>Sejauh diizinkan oleh hukum yang berlaku, pengelola tidak bertanggung jawab atas kehilangan data, kehilangan keuntungan, atau kerugian tidak langsung yang timbul dari pemakaian atau ketidakmampuan memakai situs ini.</p>

        <h2>Kontak</h2>
        <p>Pertanyaan tentang ketentuan ini dapat dikirim lewat <a href="https://github.com/puntoalwan/kelola-uang/issues">issue di repositori GitHub</a>.</p>
      </main>
      <footer className="site">
        <nav className="wrap" aria-label="Tautan informasi">
          <Link href="/">Halaman depan</Link>
          <Link href="/aplikasi">Aplikasi</Link>
          <Link href="/privasi">Kebijakan Privasi</Link>
        </nav>
      </footer>
    </>
  );
}
