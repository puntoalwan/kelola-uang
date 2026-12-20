"use client";

import { useEffect, useState } from "react";

type Tema = "light" | "dark";

const KUNCI_SIMPAN = "kelola-uang-tema";
const WARNA_TEMA: Record<Tema, string> = { light: "#FBFBF8", dark: "#0A0A0A" };

function bacaTema(): Tema {
  const atribut = document.documentElement.dataset.theme;
  if (atribut === "light" || atribut === "dark") return atribut;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function samakanBilahBrowser(tema: Tema) {
  document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach((meta) => {
    meta.removeAttribute("media");
    meta.content = WARNA_TEMA[tema];
  });
}

export default function ThemeToggle() {
  const [tema, setTema] = useState<Tema | null>(null);

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const sinkron = () => {
      const aktif = bacaTema();
      setTema(aktif);
      samakanBilahBrowser(aktif);
    };
    sinkron();

    // Selama pengguna belum memilih manual, tema ikut berubah bersama sistem.
    const ubahSistem = () => {
      if (!document.documentElement.dataset.theme) sinkron();
    };
    media.addEventListener("change", ubahSistem);
    return () => media.removeEventListener("change", ubahSistem);
  }, []);

  function gantiTema() {
    const berikut: Tema = bacaTema() === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = berikut;
    try {
      localStorage.setItem(KUNCI_SIMPAN, berikut);
    } catch {
      /* penyimpanan diblokir: tema tetap berganti untuk sesi ini */
    }
    samakanBilahBrowser(berikut);
    setTema(berikut);
  }

  const label =
    tema === "dark"
      ? "Ganti ke mode terang"
      : tema === "light"
        ? "Ganti ke mode gelap"
        : "Ganti mode terang atau gelap";

  return (
    <button
      type="button"
      className="btn-tema"
      onClick={gantiTema}
      aria-label={label}
      title={label}
    >
      <svg className="ikon-bulan" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
      </svg>
      <svg className="ikon-matahari" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
      </svg>
    </button>
  );
}
