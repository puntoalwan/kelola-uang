"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";

// Navigasi bawah + scroll-spy: port script index.html, listener dilepas saat unmount.
export default function NavIndikator() {
  const ulRef = useRef<HTMLUListElement>(null);
  const indRef = useRef<HTMLLIElement>(null);

  useEffect(() => {
    if (!ulRef.current || !indRef.current) return;
    const ul: HTMLUListElement = ulRef.current;
    const ind: HTMLLIElement = indRef.current;
    const links = Array.from(ul.querySelectorAll<HTMLAnchorElement>('a[href^="#"]'));
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!links.length) return;

    // Geser indikator ke balok tautan aktif (hilang saat reduced-motion / layar sempit).
    function pindah(a: HTMLAnchorElement | null) {
      if (!a || reduce.matches || window.innerWidth < 720) {
        ind.style.opacity = "0";
        return;
      }
      const pad = parseFloat(getComputedStyle(ul).paddingInlineStart) || 0;
      ind.style.opacity = "1";
      ind.style.inlineSize = a.offsetWidth + "px";
      ind.style.transform = "translateX(" + (a.offsetLeft - pad) + "px)";
    }

    const pengamat =
      "IntersectionObserver" in window
        ? new IntersectionObserver(
            (entries) => {
              entries.forEach((en) => {
                if (!en.isIntersecting) return;
                const id = "#" + en.target.id;
                const aktif = links.find((l) => l.getAttribute("href") === id);
                if (!aktif) return;
                links.forEach((l) => {
                  if (l === aktif) l.setAttribute("aria-current", "location");
                  else l.removeAttribute("aria-current");
                });
                pindah(aktif);
              });
            },
            { rootMargin: "-45% 0px -50% 0px" }
          )
        : null;

    if (pengamat) {
      document.querySelectorAll("main > section[id]").forEach((s) => pengamat.observe(s));
    }

    // Klik tautan langsung menggeser indikator.
    const klik = links.map((l) => {
      const h = () => pindah(l);
      l.addEventListener("click", h);
      return h;
    });

    const onResize = () => {
      pindah(ul.querySelector<HTMLAnchorElement>("a[aria-current]"));
    };
    window.addEventListener("resize", onResize, { passive: true });

    // Setelah halaman selesai dimuat, indikator disembunyikan sampai ada seksi aktif.
    const saatLoad = () => {
      ind.style.opacity = "0";
    };
    if (document.readyState === "complete") saatLoad();
    else window.addEventListener("load", saatLoad);

    return () => {
      pengamat?.disconnect();
      links.forEach((l, i) => l.removeEventListener("click", klik[i]));
      window.removeEventListener("resize", onResize);
      window.removeEventListener("load", saatLoad);
    };
  }, []);

  return (
    <nav className="nav-main" aria-label="Navigasi utama">
      <ul ref={ulRef}>
        <li className="nav-indikator" aria-hidden="true" ref={indRef}></li>
        <li>
          <a href="#fitur">
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path d="M12 3 3 10v11h6v-7h6v7h6V10Z" />
            </svg>
            <span>Fitur</span>
          </a>
        </li>
        <li>
          <a href="#langkah">
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm-2 15-5-5 1.4-1.4L10 14.2l7.6-7.6L19 8Z" />
            </svg>
            <span>Cara pakai</span>
          </a>
        </li>
        <li>
          <a href="#faq">
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm1 15h-2v-2h2Zm1.8-6.2-.9.9c-.6.6-.9 1.1-.9 2.3h-2v-.5c0-.9.4-1.7 1-2.3l1.1-1.1a1.9 1.9 0 1 0-3.3-1.3H8a4 4 0 1 1 6.8 2.8Z" />
            </svg>
            <span>Tanya</span>
          </a>
        </li>
        <li>
          <Link className="nav-cta" href="/aplikasi">
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path d="M19 19H5V5h7V3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14c1.1 0 2-.9 2-2v-7h-2v7ZM14 3v2h3.59l-9.83 9.83 1.41 1.41L19 6.41V10h2V3h-7Z" />
            </svg>
            <span>Buka app</span>
          </Link>
        </li>
      </ul>
    </nav>
  );
}
