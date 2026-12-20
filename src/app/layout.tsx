import type { Metadata, Viewport } from "next";
import PwaRegister from "@/components/pwa-register";
import "./globals.css";

const SITE_URL = "https://kelola-uang-eta.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Kelola Uang, buku tabungan digital tanpa akun",
    template: "%s | Kelola Uang",
  },
  description:
    "Kelola Uang mencatat pemasukan dan pengeluaran di browser Anda: saldo, anggaran per kategori, tujuan tabungan, dan riwayat transaksi. Gratis, tanpa akun, data tidak dikirim ke server.",
  openGraph: {
    title: "Kelola Uang, buku tabungan digital tanpa akun",
    description:
      "Catat pemasukan dan pengeluaran, atur anggaran, dan lihat sisa uang hari ini. Data tersimpan di perangkat Anda.",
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
    { media: "(prefers-color-scheme: light)", color: "#FFFFFF" },
    { media: "(prefers-color-scheme: dark)", color: "#060907" },
  ],
  colorScheme: "light dark",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body>
        {children}
        <PwaRegister />
      </body>
    </html>
  );
}
