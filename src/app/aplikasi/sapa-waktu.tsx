"use client";

/* Sapaan hangat berdasarkan jam lokal perangkat, tampil di tab Ringkasan
 * tepat di atas label Saldo. Nama panggilan diambil dari kata pertama nama
 * akun (contoh: "Rey Putra" → "rey"); tanpa nama, sapaan memakai kalimat
 * umum. Komponen ini hanya dirender di klien (chunk dasbor dimuat dengan
 * ssr: false), jadi menghitung jam saat pasang tidak bisa menyebabkan
 * ketidakcocokan hidrasi — dan disegarkan tiap menit supaya sapaan ikut
 * berganti saat aplikasi dipakai melewati perbatasan rentang jam.
 */

import { useEffect, useState } from "react";

function sapaan(jam: number, panggilan: string): string {
  const dgn = panggilan ? `, ${panggilan}` : "";
  if (jam < 3) return panggilan ? `Masih terjaga${dgn}?` : "Halo, masih melek pagi-pagi buta";
  if (jam < 6) return `Subuh yang tenang${dgn}`;
  if (jam < 11) return `Selamat pagi${dgn}`;
  if (jam < 15) return `Selamat siang${dgn}`;
  if (jam < 18) return `Selamat sore${dgn}`;
  return `Selamat malam${dgn}`;
}

function sapaanSekarang(nama: string): string {
  const panggilan = nama.split(/\s+/)[0].slice(0, 20);
  return sapaan(new Date().getHours(), panggilan);
}

export default function SapaWaktu({ nama }: { nama: string }) {
  const [sapa, setSapa] = useState(() => sapaanSekarang(nama));

  useEffect(() => {
    const segarkan = () => setSapa(sapaanSekarang(nama));
    const penjeda = window.setInterval(segarkan, 60_000);
    return () => window.clearInterval(penjeda);
  }, [nama]);

  return <p className="hero-sapa">{sapa}</p>;
}
