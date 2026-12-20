"use client";

/*
 * From Uiverse.io by JustCode14 - https://uiverse.io/JustCode14/red-dingo-61
 * MIT License, Copyright (c) JustCode14
 */

import { useEffect, useState } from "react";

type Tema = "light" | "dark";

const KUNCI_SIMPAN = "kelola-uang-tema";
const WARNA_TEMA: Record<Tema, string> = { light: "#F8F9FF", dark: "#111318" };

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
    <label className="tema-sakelar" title={label}>
      <input
        type="checkbox"
        role="switch"
        className="tema-sakelar__input"
        checked={tema === "dark"}
        onChange={gantiTema}
        aria-label={label}
      />
      <span className="tema-sakelar__slider">
        <span className="tema-sakelar__bintang tema-sakelar__bintang--1" aria-hidden="true" />
        <span className="tema-sakelar__bintang tema-sakelar__bintang--2" aria-hidden="true" />
        <span className="tema-sakelar__bintang tema-sakelar__bintang--3" aria-hidden="true" />
        <svg viewBox="0 0 16 16" className="tema-sakelar__awan" aria-hidden="true" focusable="false">
          <path
            transform="matrix(.77976 0 0 .78395-299.99-418.63)"
            fill="#fff"
            d="m391.84 540.91c-.421-.329-.949-.524-1.523-.524-1.351 0-2.451 1.084-2.485 2.435-1.395.526-2.388 1.88-2.388 3.466 0 1.874 1.385 3.423 3.182 3.667v.034h12.73v-.006c1.775-.104 3.182-1.584 3.182-3.395 0-1.747-1.309-3.186-2.994-3.379.007-.106.011-.214.011-.322 0-2.707-2.271-4.901-5.072-4.901-2.073 0-3.856 1.202-4.643 2.925"
          />
        </svg>
      </span>
    </label>
  );
}
