import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Kelola Uang",
    short_name: "Kelola Uang",
    description:
      "Buku tabungan digital: catat pemasukan dan pengeluaran, atur anggaran, dan pantau tujuan tabungan. Data tersimpan di akun Anda dan sinkron antar perangkat.",
    start_url: "/aplikasi",
    scope: "/",
    display: "standalone",
    background_color: "#FBFBF8",
    theme_color: "#FBFBF8",
    lang: "id",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
