"use client";

/*
 * From Uiverse.io by MRez321 - https://uiverse.io/MRez321/strong-skunk-73
 * MIT License, Copyright (c) MRez321 (Reza)
 */

import { useEffect, useState } from "react";

type Tema = "light" | "dark";

const KUNCI_SIMPAN = "kelola-uang-tema";
// Samakan dengan --ground di tokens.css agar bilah browser tidak berkedip.
const WARNA_TEMA: Record<Tema, string> = { light: "#FAFAFA", dark: "#101012" };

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
    <span className="sakelar-tema">
      <input
        type="checkbox"
        id="sakelar-tema"
        role="switch"
        className="sakelar-tema__input"
        checked={tema === "dark"}
        onChange={gantiTema}
        aria-label={label}
      />
      <label htmlFor="sakelar-tema" className="sakelar-tema__label" title={label}>
        <span className="sakelar-tema__tombol" aria-hidden="true" />
        <span className="sakelar-tema__ikon sakelar-tema__ikon--bulan" aria-hidden="true">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" focusable="false">
            <path
              fillRule="evenodd"
              d="M9.528 1.718a.75.75 0 01.162.819A8.97 8.97 0 009 6a9 9 0 009 9 8.97 8.97 0 003.463-.69.75.75 0 01.981.98 10.503 10.503 0 01-9.694 6.46c-5.799 0-10.5-4.701-10.5-10.5 0-4.368 2.667-8.112 6.46-9.694a.75.75 0 01.818.162z"
              clipRule="evenodd"
            />
          </svg>
        </span>
        <span className="sakelar-tema__ikon sakelar-tema__ikon--matahari" aria-hidden="true">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" focusable="false">
            <path d="M12 2.25a.75.75 0 01.75.75v2.25a.75.75 0 01-1.5 0V3a.75.75 0 01.75-.75zM7.5 12a4.5 4.5 0 119 0 4.5 4.5 0 01-9 0zM18.894 6.166a.75.75 0 00-1.06-1.06l-1.591 1.59a.75.75 0 101.06 1.061l1.591-1.59zM21.75 12a.75.75 0 01-.75.75h-2.25a.75.75 0 010-1.5H21a.75.75 0 01.75.75zM17.834 18.894a.75.75 0 001.06-1.06l-1.59-1.591a.75.75 0 10-1.061 1.06l1.59 1.591zM12 18a.75.75 0 01.75.75V21a.75.75 0 01-1.5 0v-2.25A.75.75 0 0112 18zM7.758 17.303a.75.75 0 00-1.061-1.06l-1.591 1.59a.75.75 0 001.06 1.061l1.591-1.59zM6 12a.75.75 0 01-.75.75H3a.75.75 0 010-1.5h2.25A.75.75 0 016 12zM6.697 7.757a.75.75 0 001.06-1.06l-1.59-1.591a.75.75 0 00-1.061 1.06l1.59 1.591z" />
          </svg>
        </span>
      </label>
    </span>
  );
}
