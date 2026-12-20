"use client";

import { useRef, useState } from "react";

// Demo buku tabungan: replika script index.html, ditulis ulang dengan React.
type Jenis = "masuk" | "keluar";

type Transaksi = {
  id: number;
  ket: string;
  jenis: Jenis;
  jumlah: number;
};

const fmt = new Intl.NumberFormat("id-ID");

// 4 transaksi contoh awal, sama seperti data di index.html.
const DATA_AWAL: Transaksi[] = [
  { id: 1, ket: "Kopi sore", jenis: "keluar", jumlah: 60000 },
  { id: 2, ket: "Belanja mingguan", jenis: "keluar", jumlah: 350000 },
  { id: 3, ket: "Isi listrik", jenis: "keluar", jumlah: 250000 },
  { id: 4, ket: "Gaji bulanan", jenis: "masuk", jumlah: 4500000 },
];

export default function Demo() {
  const [data, setData] = useState<Transaksi[]>(DATA_AWAL);
  const [ket, setKet] = useState("Kopi");
  const [jumlah, setJumlah] = useState("25000");
  const [jenis, setJenis] = useState<Jenis>("keluar");
  const [ketSalah, setKetSalah] = useState(false);
  const [jumlahSalah, setJumlahSalah] = useState(false);
  const [status, setStatus] = useState("Data contoh tidak disimpan ke perangkat.");
  const [statusSalah, setStatusSalah] = useState(false);
  // Id transaksi teratas yang sedang dianimasikan (.baru), null kalau tidak ada.
  const [baruId, setBaruId] = useState<number | null>(null);
  const idBerikut = useRef(DATA_AWAL.length + 1);

  const saldo = data.reduce(
    (a, t) => a + (t.jenis === "masuk" ? t.jumlah : -t.jumlah),
    0
  );
  const teksSaldo = (saldo < 0 ? "\u2212" : "") + "Rp" + fmt.format(Math.abs(saldo));

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const ketBersih = ket.trim();
    const nilai = Number(jumlah.replace(/[^\d]/g, ""));
    const ketInvalid = !ketBersih;
    const jumlahInvalid = !nilai || nilai > 999999999999;

    setKetSalah(ketInvalid);
    setJumlahSalah(jumlahInvalid);

    if (ketInvalid || jumlahInvalid) {
      setStatusSalah(true);
      setStatus(
        !ketBersih
          ? "Tulis keterangan singkat lebih dulu."
          : "Masukkan jumlah rupiah lebih besar dari nol."
      );
      return;
    }

    const id = idBerikut.current++;
    // Catatan baru masuk ke paling atas.
    setData((sebelumnya) => [
      { id, ket: ketBersih, jenis, jumlah: Math.round(nilai) },
      ...sebelumnya,
    ]);
    // Sama seperti script asli: kelas .baru dilepas via animationend,
    // atau tidak dipasang sama sekali saat reduced-motion.
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setBaruId(id);
    }
    setStatusSalah(false);
    setStatus(
      ketBersih +
        " (" +
        (jenis === "masuk" ? "+" : "\u2212") +
        "Rp" +
        fmt.format(Math.round(nilai)) +
        ") dicatat. Data contoh tidak disimpan."
    );
    setKet("");
  }

  return (
    <div className="demo" data-slot="demo" aria-labelledby="demo-judul">
      <div className="demo-kepala">
        <h2 id="demo-judul">Contoh buku tabungan</h2>
        <span className="demo-tag">Data contoh</span>
      </div>
      <p className="demo-label">Saldo</p>
      <p className="demo-saldo" id="demo-saldo" aria-live="polite">
        {teksSaldo}
      </p>
      <ul className="demo-daftar" id="demo-daftar" aria-label="Transaksi contoh">
        {data.slice(0, 5).map((t) => (
          <li
            key={t.id}
            className={t.id === baruId ? "baru" : undefined}
            onAnimationEnd={t.id === baruId ? () => setBaruId(null) : undefined}
          >
            <span>{t.ket}</span>
            <span className={"jumlah " + t.jenis}>
              {(t.jenis === "masuk" ? "+" : "\u2212") + "Rp" + fmt.format(t.jumlah)}
            </span>
          </li>
        ))}
      </ul>
      <form className="demo-form" id="demo-form" noValidate onSubmit={handleSubmit}>
        <div className="demo-field">
          <label htmlFor="demo-ket">Keterangan</label>
          <input
            type="text"
            id="demo-ket"
            name="ket"
            maxLength={30}
            autoComplete="off"
            value={ket}
            aria-invalid={ketSalah ? true : undefined}
            onChange={(e) => setKet(e.target.value)}
          />
        </div>
        <div className="demo-field">
          <label htmlFor="demo-jumlah">Jumlah (Rp)</label>
          <input
            type="text"
            id="demo-jumlah"
            name="jumlah"
            inputMode="numeric"
            autoComplete="off"
            value={jumlah}
            aria-invalid={jumlahSalah ? true : undefined}
            onChange={(e) => setJumlah(e.target.value)}
          />
        </div>
        <div className="demo-field">
          <label htmlFor="demo-jenis">Jenis</label>
          <select
            id="demo-jenis"
            name="jenis"
            value={jenis}
            onChange={(e) => setJenis(e.target.value === "masuk" ? "masuk" : "keluar")}
          >
            <option value="keluar">Pengeluaran</option>
            <option value="masuk">Pemasukan</option>
          </select>
        </div>
        <button type="submit" className="btn-stamp">
          Catat di contoh
        </button>
      </form>
      <p
        className="demo-catatan"
        id="demo-status"
        role="status"
        data-error={statusSalah ? "true" : undefined}
      >
        {status}
      </p>
    </div>
  );
}
