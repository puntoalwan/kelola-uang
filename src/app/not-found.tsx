import type { Metadata } from "next";
import Link from "next/link";
import "./not-found.css";

export const metadata: Metadata = {
  title: "404 — Halaman tidak ditemukan",
};

/* Halaman 404: kartu tengah satu layar, gaya sama dengan desain situs. */
export default function HalamanTidakDitemukan() {
  return (
    <main className="kartu">
      <p className="kode">404</p>
      <h1>Halaman ini tidak ada di buku</h1>
      <p>Alamat yang Anda buka tidak tercatat. Mungkin ada salah ketik, atau halaman sudah dipindahkan. Data keuangan Anda di browser ini tidak terpengaruh.</p>
      <div className="aksi">
        <Link className="btn-stamp" href="/aplikasi">Buka aplikasi</Link>
        <Link className="link" href="/">Kembali ke halaman depan</Link>
      </div>
    </main>
  );
}
