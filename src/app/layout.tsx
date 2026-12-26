import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import PwaRegister from "@/components/pwa-register";
// tokens.css sengaja dimuat sebelum globals.css agar variabel palet sudah ada
// saat aturan komponen dibaca.
import "./tokens.css";
import "./globals.css";

// Tipografi: Inter untuk antarmuka dan angka keuangan. Angka memakai
// font-variant-numeric: tabular-nums (lihat tokens.css), jadi kolom uang tetap
// sejajar tanpa keluarga monospace.
// next/font mengunduh berkas saat build lalu menyajikannya dari domain sendiri.
const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  variable: "--font-inter",
  display: "swap",
});

const SITE_URL = "https://kelola-uang-eta.vercel.app";

// Pasang tema pilihan pengguna sebelum halaman dilukis agar tidak berkedip.
// Tanpa pilihan tersimpan, CSS light-dark() mengikuti prefers-color-scheme.
// Sekaligus tandai bila browser menyimpan sesi akun: halaman /aplikasi
// dirender statis dengan form auth, lalu CSS menyembunyikannya sampai
// pemeriksaan sesi selesai supaya tidak ada kedipan form untuk pengguna lama.
const skripTema =
  '(function(){try{var t=localStorage.getItem("kelola-uang-tema");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t;for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);if(k&&k.indexOf("sb-")===0&&k.indexOf("auth-token")!==-1){document.documentElement.dataset.sesi="ada";break;}}}catch(e){}})();';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Kelola Uang, buku tabungan digital dengan sinkronisasi akun",
    template: "%s | Kelola Uang",
  },
  description:
    "Kelola Uang mencatat pemasukan dan pengeluaran: saldo, anggaran per kategori, tujuan tabungan, dan riwayat transaksi. Data tersimpan di akunmu dan sinkron antar perangkat. Gratis, tanpa iklan dan pelacak.",
  openGraph: {
    title: "Kelola Uang, buku tabungan digital dengan sinkronisasi akun",
    description:
      "Catat pemasukan dan pengeluaran, atur anggaran, dan lihat sisa uang hari ini. Data tersimpan di akunmu dan sinkron antar perangkat.",
    type: "website",
    locale: "id_ID",
    siteName: "Kelola Uang",
    url: SITE_URL,
    images: [{ url: "/og.png", width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
  },
  icons: {
    icon: [{ url: "/icon-192.png", type: "image/png", sizes: "192x192" }],
    apple: [{ url: "/icon-192.png" }],
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FAFAFA" },
    { media: "(prefers-color-scheme: dark)", color: "#101012" },
  ],
  colorScheme: "light dark",
  // Layar berponi: latar halaman ikut mengisi area takik, lalu header, bilah
  // bawah, sheet, dan toast memakai env(safe-area-inset-*) agar tidak tertutup.
  viewportFit: "cover",
  // Papan tombol di ponsel mengecilkan area tampilan, bukan menutupinya, jadi
  // kolom isian yang sedang difokus tetap terlihat.
  interactiveWidget: "resizes-content",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={inter.variable}
      suppressHydrationWarning
    >
      <body>
        <script dangerouslySetInnerHTML={{ __html: skripTema }} />
        {children}
        <PwaRegister />
      </body>
    </html>
  );
}
