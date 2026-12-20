import type { Metadata } from "next";
import Aplikasi from "./aplikasi";

export const metadata: Metadata = {
  title: { absolute: "Aplikasi Keuangan | Kelola Uang" },
  description:
    "Catat pemasukan dan pengeluaran, atur anggaran per kategori, dan pantau tujuan tabungan. Data tersimpan di akun Anda dan sinkron antar perangkat.",
  alternates: { canonical: "/aplikasi" },
};

export default function HalamanAplikasi() {
  return <Aplikasi />;
}
