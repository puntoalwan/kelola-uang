import type { Metadata } from "next";
import Link from "next/link";
import ThemeToggle from "@/components/theme-toggle";
import "../legal.css";

export const metadata: Metadata = {
  title: "Kebijakan Privasi",
  description:
    "Kebijakan Privasi Kelola Uang: data keuangan Anda tersimpan di browser sendiri, tanpa akun, tanpa iklan, dan tanpa pelacak.",
};

export default function HalamanPrivasi() {
  return (
    <>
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
      <main className="wrap">
        <h1>Kebijakan Privasi</h1>
        <p className="diperbarui">Terakhir diperbarui: 18 Desember 2026</p>
        <p>Kelola Uang dibuat agar Anda bisa mencatat keuangan tanpa membuat akun. Halaman ini menjelaskan data apa yang tersimpan di perangkat Anda, apa yang tidak dikumpulkan, dan cara menghapusnya.</p>

        <h2>Data yang tersimpan di perangkat</h2>
        <p>Aplikasi menyimpan data berikut di <code>localStorage</code> browser pada perangkat Anda:</p>
        <ul>
          <li>Transaksi: tanggal, jenis, jumlah, keterangan, dan kategori.</li>
          <li>Anggaran bulanan per kategori.</li>
          <li>Tujuan tabungan: nama, target, jumlah terkumpul, dan tenggat.</li>
          <li>Aset dan utang: nama, jenis, nilai, sisa, dan cicilan per bulan.</li>
          <li>Target tabungan versi lama, bila pernah dipakai.</li>
        </ul>
        <p>Data tersebut <strong>tidak dikirim ke server Kelola Uang</strong> dan tidak meninggalkan browser kecuali Anda mengunduhnya sendiri.</p>

        <h2>Data yang tidak dikumpulkan</h2>
        <ul>
          <li>Tidak ada pendaftaran akun dan tidak ada permintaan email, nomor telepon, atau nomor rekening.</li>
          <li>Tidak ada cookie iklan, layanan analitik, piksel pelacak, atau widget pihak ketiga.</li>
          <li>Huruf Plus Jakarta Sans dan IBM Plex Mono disajikan dari domain ini, bukan dari Google Fonts.</li>
        </ul>

        <h2>Hosting dan log teknis</h2>
        <p>Situs statis ini disajikan lewat jaringan Vercel. Sebagai penyedia hosting, Vercel dapat memproses log akses teknis standar seperti alamat IP, jenis peramban, dan waktu permintaan untuk keamanan serta operasi layanan. Log tersebut tidak digabungkan dengan data keuangan di <code>localStorage</code> dan tidak dipakai untuk profil iklan.</p>

        <h2>Ekspor dan pencadangan</h2>
        <p>Tombol Unduh CSV menyusun berkas langsung di browser dari data lokal. Berkas hasil unduhan menjadi milik dan tanggung jawab Anda.</p>

        <h2>Menghapus data</h2>
        <p>Anda dapat menghapus transaksi, tujuan, aset, utang, atau anggaran dari dalam aplikasi. Untuk menghapus semuanya sekaligus, bersihkan data situs ini melalui pengaturan browser. Penghapusan bersifat permanen pada perangkat tersebut dan tidak ada salinan yang perlu dihapus di server.</p>

        <h2>Perubahan kebijakan</h2>
        <p>Jika ada perubahan cara penyimpanan data, halaman ini akan diperbarui beserta tanggal di bagian atas.</p>

        <h2>Kontak</h2>
        <p>Pertanyaan tentang privasi dapat dikirim lewat <a href="https://github.com/puntoalwan/kelola-uang/issues">issue di repositori GitHub</a>.</p>
      </main>
      <footer className="site">
        <div className="wrap">
          <Link href="/">Halaman depan</Link>
          <Link href="/aplikasi">Aplikasi</Link>
          <Link href="/syarat">Ketentuan Layanan</Link>
        </div>
      </footer>
    </>
  );
}
