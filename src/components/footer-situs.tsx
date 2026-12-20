import Link from "next/link";

type Props = {
  /** Halaman login/daftar tidak menampilkan tautan repositori. */
  ringkas?: boolean;
};

export default function FooterSitus({ ringkas = false }: Props) {
  return (
    <footer className="site footer-situs">
      <div className="wrap footer-situs__isi">
        <p className="footer-situs__nama">Kelola Uang · Buku tabungan &amp; pencatat keuangan pribadi.</p>
        <p>Data terenkripsi, tersimpan di akun Anda, dan sinkron antar perangkat.</p>
        <p className="footer-situs__tautan">
          <Link href="/privasi">Kebijakan Privasi</Link>
          <span aria-hidden="true"> · </span>
          <Link href="/syarat">Ketentuan Layanan</Link>
          {!ringkas && (
            <>
              <span aria-hidden="true"> · </span>
              <a href="https://github.com/puntoalwan/kelola-uang">Kode di GitHub</a>
            </>
          )}
        </p>
        <p>© 2026 Kelola Uang</p>
      </div>
    </footer>
  );
}
