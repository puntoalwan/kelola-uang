import type { Metadata } from "next";
import { headers } from "next/headers";
import Aplikasi from "./aplikasi";

export const metadata: Metadata = {
  title: { absolute: "Aplikasi Keuangan | Kelola Uang" },
  description:
    "Catat pemasukan dan pengeluaran, atur anggaran per kategori, dan pantau tujuan tabungan. Data tersimpan di akunmu dan sinkron antar perangkat.",
  alternates: { canonical: "/aplikasi" },
};

/* Halaman ini memakai CSP berbasis nonce lewat proxy.ts. Next hanya menyisipkan
   nonce saat render, dan nonce tidak sampai ke skrip hidrasi kalau halaman punya
   shell statis. Jadi segmen ini sengaja memblokir: pembacaan header dilakukan
   di tingkat halaman, bukan di dalam Suspense. Halaman pemasaran tidak terpengaruh
   dan tetap statis. */
export const instant = false;

export default async function HalamanAplikasi() {
  await headers();
  return <Aplikasi />;
}
