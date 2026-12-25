import type { Metadata } from "next";
import Link from "next/link";
import ThemeToggle from "@/components/theme-toggle";
import "../legal.css";

export const metadata: Metadata = {
  title: "Kebijakan Privasi",
  description:
    "Kebijakan Privasi Kelola Uang: data keuangan tersimpan di akunmu di Supabase, sinkron antar perangkat, tanpa iklan dan tanpa pelacak.",
  alternates: { canonical: "/privasi" },
};

export default function HalamanPrivasi() {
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
        <h1>Kebijakan Privasi</h1>
        <p className="diperbarui">Terakhir diperbarui: 20 Desember 2026</p>
        <p>Kelola Uang memakai akun agar data keuanganmu bisa disimpan dan disinkronkan antar perangkat. Halaman ini menjelaskan data apa yang disimpan, di mana, dan cara menghapusnya.</p>

        <h2>Data akun</h2>
        <ul>
          <li>Alamat email yang kamu daftarkan dan gunakan untuk masuk.</li>
          <li>Password yang di-hash oleh layanan autentikasi; pengelola tidak dapat membaca password aslimu.</li>
          <li>Token sesi login yang disimpan di browser agar kamu tetap masuk.</li>
          <li>Kode OTP yang dikirim ke email untuk verifikasi akun dan reset password.</li>
        </ul>

        <h2>Data keuangan</h2>
        <p>Setelah kamu masuk, data berikut disimpan di database akunmu pada Supabase dan disinkronkan ke browser:</p>
        <ul>
          <li>Transaksi: tanggal, jenis, jumlah, keterangan, kategori, dan akun sumber dana/tujuan transfer.</li>
          <li>Anggaran bulanan per kategori.</li>
          <li>Tujuan tabungan: nama, target, jumlah terkumpul, dan tenggat.</li>
          <li>Aset dan utang: nama, jenis, nilai, sisa, dan cicilan per bulan.</li>
        </ul>
        <p>Browser juga menyimpan salinan lokal di <code>localStorage</code> sebagai cache dan agar aplikasi tetap ringan. Setiap pengguna hanya dapat mengakses datanya sendiri berkat aturan keamanan baris (Row Level Security) di database.</p>

        <h2>Pencatatan dengan suara</h2>
        <p>Di dialog Catat Transaksi tersedia tombol suara. Saat kamu menekannya, browser meminta izin mikrofon lebih dulu. Bunyi yang ditangkap dikirim ke layanan pengenalan suara milik pembuat browser (misalnya Google untuk Chrome atau Microsoft untuk Edge) untuk diubah menjadi teks, lalu teksnya diolah di perangkatmu menjadi isian transaksi. Teks yang sama dikirim ke endpoint ekstraksi di server Kelola Uang untuk memeriksa tanggal dan menyusun balasan singkat; teks itu tidak disimpan di server. Rekaman tidak disimpan oleh Kelola Uang, dan mikrofon berhenti begitu dialog ditutup. Kalau kamu tidak ingin memakai fitur ini, cukup ketik transaksinya secara manual; tidak ada yang berjalan di latar.</p>

        <h2>Data yang tidak dikumpulkan</h2>
        <ul>
          <li>Tidak ada permintaan nomor telepon, nomor rekening, atau data kartu pembayaran.</li>
          <li>Tidak ada cookie iklan, layanan analitik, piksel pelacak, atau widget pihak ketiga.</li>
          <li>Huruf antarmuka diunduh saat proses build lalu disajikan dari domain ini; browser tidak menghubungi Google Fonts saat membuka halaman.</li>
        </ul>

        <h2>Layanan pihak ketiga</h2>
        <ul>
          <li><strong>Supabase</strong> menyimpan akun (autentikasi) dan data keuanganmu di database.</li>
          <li><strong>Penyedia pengenalan suara browser</strong> mengubah ucapan menjadi teks hanya saat kamu menekan tombol suara. Bunyi tidak disimpan oleh Kelola Uang.</li>
          <li><strong>Vercel</strong> menyajikan situs dan memproses log akses teknis standar seperti alamat IP, jenis peramban, dan waktu permintaan untuk keamanan serta operasi layanan.</li>
          <li><strong>Penyedia email</strong> yang dikonfigurasi pengelola mengirim email verifikasi dan reset password berisi kode OTP.</li>
        </ul>
        <p>Data tersebut tidak dijual dan tidak dipakai untuk profil iklan.</p>

        <h2>Ekspor dan pencadangan</h2>
        <p>Tombol Unduh CSV dan Backup JSON menyusun berkas langsung di browser dari datamu. Berkas hasil unduhan menjadi milik dan tanggung jawabmu.</p>

        <h2>Menghapus data</h2>
        <p>Kamu dapat menghapus transaksi, tujuan, aset, utang, atau anggaran dari dalam aplikasi. Keluar dari akun akan membersihkan cache lokal di browser. Untuk menghapus akun beserta seluruh data keuangannya di server, hubungi pengelola melalui <a href="https://github.com/puntoalwan/kelola-uang/issues">issue di repositori GitHub</a>.</p>

        <h2>Perubahan kebijakan</h2>
        <p>Jika ada perubahan cara penyimpanan atau pemrosesan data, halaman ini akan diperbarui beserta tanggal di bagian atas.</p>

        <h2>Kontak</h2>
        <p>Pertanyaan tentang privasi dapat dikirim lewat <a href="https://github.com/puntoalwan/kelola-uang/issues">issue di repositori GitHub</a>.</p>
      </main>
      <footer className="site">
        <nav className="wrap" aria-label="Tautan informasi">
          <Link href="/">Halaman depan</Link>
          <Link href="/aplikasi">Aplikasi</Link>
          <Link href="/syarat">Ketentuan Layanan</Link>
        </nav>
      </footer>
    </>
  );
}
