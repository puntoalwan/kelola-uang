import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, Plus_Jakarta_Sans } from "next/font/google";
import PwaRegister from "@/components/pwa-register";
import "./globals.css";

// Tipografi: Plus Jakarta Sans untuk antarmuka, IBM Plex Mono untuk angka keuangan.
// next/font mengunduh berkas saat build lalu menyajikannya dari domain sendiri.
const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-ibm-plex-mono",
  display: "swap",
});

const SITE_URL = "https://kelola-uang-eta.vercel.app";

// Pasang tema pilihan pengguna sebelum halaman dilukis agar tidak berkedip.
// Tanpa pilihan tersimpan, CSS light-dark() mengikuti prefers-color-scheme.
const skripTema =
  '(function(){try{var t=localStorage.getItem("kelola-uang-tema");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t;}catch(e){}})();';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Kelola Uang, buku tabungan digital dengan sinkronisasi akun",
    template: "%s | Kelola Uang",
  },
  description:
    "Kelola Uang mencatat pemasukan dan pengeluaran: saldo, anggaran per kategori, tujuan tabungan, dan riwayat transaksi. Data tersimpan di akun Anda dan sinkron antar perangkat. Gratis, tanpa iklan dan pelacak.",
  openGraph: {
    title: "Kelola Uang, buku tabungan digital dengan sinkronisasi akun",
    description:
      "Catat pemasukan dan pengeluaran, atur anggaran, dan lihat sisa uang hari ini. Data tersimpan di akun Anda dan sinkron antar perangkat.",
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
    { media: "(prefers-color-scheme: light)", color: "#FBFBF8" },
    { media: "(prefers-color-scheme: dark)", color: "#0A0A0A" },
  ],
  colorScheme: "light dark",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${plusJakarta.variable} ${ibmPlexMono.variable}`}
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
