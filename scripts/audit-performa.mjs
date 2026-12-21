/*
 * Audit performa (baseline & regresi).
 *
 * Mengukur halaman dengan kondisi yang sama setiap kali dijalankan:
 *   - layar 390x844, piksel 2x (ponsel)
 *   - CPU diperlambat 4x (Emulation.setCPUThrottlingRate)
 *   - jaringan Slow 4G (1,6 Mbps turun / 750 kbps naik, RTT 150 ms)
 *
 * Angka yang dilaporkan: LCP, CLS, TBT (long task), waktu interaksi pertama
 * (klik tab), byte JS/CSS/font yang benar-benar terkirim, dan header aset.
 *
 * Prasyarat: build sudah jalan di `next start` (default port 4320).
 *
 *   node scripts/audit-performa.mjs
 *   BASE=http://localhost:4320 node scripts/audit-performa.mjs
 *
 * puppeteer-core dicari di proyek, lalu di folder PUPPETEER_DIR.
 */
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);

const BASE = process.env.BASE || "http://localhost:4320";
const EDGE =
  process.env.CHROME_PATH || "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const KELUARAN = process.env.OUT || path.join(import.meta.dirname, "audit-performa.json");
const ULANG = Number(process.env.ULANG || 3);

function cariPuppeteer() {
  const calon = ["puppeteer-core"];
  if (process.env.PUPPETEER_DIR) {
    calon.unshift(
      path.join(process.env.PUPPETEER_DIR, "node_modules", "puppeteer-core"),
      path.join(process.env.PUPPETEER_DIR, "puppeteer-core")
    );
  }
  for (const nama of calon) {
    try {
      return require(nama);
    } catch {
      /* coba kandidat berikutnya */
    }
  }
  return null;
}

const puppeteer = cariPuppeteer();
if (!puppeteer) {
  console.error("puppeteer-core tidak ditemukan. Set PUPPETEER_DIR ke folder yang memuatnya.");
  process.exit(1);
}

const HALAMAN = [
  { nama: "landing", jalur: "/" },
  { nama: "aplikasi", jalur: "/aplikasi" },
];

const SLOW_4G = {
  offline: false,
  latency: 150,
  downloadThroughput: (1.6 * 1024 * 1024) / 8,
  uploadThroughput: (750 * 1024) / 8,
};

function median(angka) {
  const urut = [...angka].sort((a, b) => a - b);
  return urut[Math.floor(urut.length / 2)];
}

async function ukurSekali(browser, jalur) {
  // Konteks baru = cache HTTP kosong, jadi tiap muat benar-benar dingin.
  const konteks = await browser.createBrowserContext();
  const page = await konteks.newPage();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const cdp = await page.createCDPSession();
  await cdp.send("Network.enable");
  await cdp.send("Network.emulateNetworkConditions", SLOW_4G);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  // Kunjungan pertama: service worker tidak boleh menyajikan berkas dari cache
  // supaya angka byte dan LCP menggambarkan muat dingin.
  await cdp.send("Network.setBypassServiceWorker", { bypass: true });

  await page.evaluateOnNewDocument(() => {
    window.__metrik = { lcp: 0, cls: 0, tbt: 0, longtask: 0, fp: 0, fcp: 0 };
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) window.__metrik.lcp = e.startTime;
    }).observe({ type: "largest-contentful-paint", buffered: true });
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) if (!e.hadRecentInput) window.__metrik.cls += e.value;
    }).observe({ type: "layout-shift", buffered: true });
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) {
        window.__metrik.longtask += 1;
        window.__metrik.tbt += Math.max(0, e.duration - 50);
      }
    }).observe({ type: "longtask", buffered: true });
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) {
        if (e.name === "first-paint") window.__metrik.fp = e.startTime;
        if (e.name === "first-contentful-paint") window.__metrik.fcp = e.startTime;
      }
    }).observe({ type: "paint", buffered: true });
  });

  const mulai = Date.now();
  await page.goto(BASE + jalur, { waitUntil: "load", timeout: 90000 });
  const muat = Date.now() - mulai;

  // Beri waktu metrik akhir (LCP bisa berubah sampai ada input) lalu sunyi sejenak.
  await new Promise((r) => setTimeout(r, 3500));

  const metrik = await page.evaluate(() => {
    const m = { ...window.__metrik };
    const nav = performance.getEntriesByType("navigation")[0];
    m.domContentLoaded = nav ? nav.domContentLoadedEventEnd : 0;
    m.load = nav ? nav.loadEventEnd : 0;
    m.transfer = { script: 0, style: 0, font: 0, image: 0, total: 0, jumlahScript: 0, jumlahFont: 0 };
    for (const r of performance.getEntriesByType("resource")) {
      const t = r.transferSize || 0;
      // Kelompokkan dari ekstensi URL, bukan initiatorType: preload font
      // ber-initiator "link" sehingga bisa salah terhitung sebagai CSS.
      const jalur = r.name.split("?")[0];
      const ekstensi = jalur.split(".").pop().toLowerCase();
      if (ekstensi === "js") {
        m.transfer.script += t;
        m.transfer.jumlahScript += 1;
      } else if (ekstensi === "css") {
        m.transfer.style += t;
      } else if (ekstensi === "woff2" || ekstensi === "woff") {
        m.transfer.font += t;
        m.transfer.jumlahFont += 1;
      } else if (["png", "jpg", "jpeg", "webp", "avif", "svg", "ico"].includes(ekstensi)) {
        m.transfer.image += t;
      }
      m.transfer.total += t;
    }
    // Dokumen HTML = encodedBodySize navigasi.
    m.transfer.html = nav ? nav.encodedBodySize : 0;
    m.transfer.total += m.transfer.html;
    return m;
  });

  // Waktu interaksi: klik tab navigasi, ukur sampai frame berikutnya benar-benar terlukis.
  const interaksi = await page.evaluate(async () => {
    const target = document.querySelector('nav.nav-main a[href="#lihat-anggaran"]') || document.querySelector("a[href]");
    if (!target) return null;
    const hasil = [];
    for (let i = 0; i < 3; i += 1) {
      const t0 = performance.now();
      target.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      hasil.push(performance.now() - t0);
      if (i < 2) await new Promise((r) => setTimeout(r, 250));
    }
    return hasil;
  });

  await page.close();
  await konteks.close();
  return {
    lcp: Math.round(metrik.lcp),
    fcp: Math.round(metrik.fcp),
    fp: Math.round(metrik.fp),
    cls: Math.round(metrik.cls * 1000) / 1000,
    tbt: Math.round(metrik.tbt),
    longtask: metrik.longtask,
    dcl: Math.round(metrik.domContentLoaded),
    load: Math.round(metrik.load),
    muatMs: muat,
    interaksi: interaksi ? Math.round(Math.max(...interaksi)) : null,
    kb: {
      js: Math.round(metrik.transfer.script / 1024),
      css: Math.round(metrik.transfer.style / 1024),
      font: Math.round(metrik.transfer.font / 1024),
      gambar: Math.round(metrik.transfer.image / 1024),
      html: Math.round(metrik.transfer.html / 1024),
      total: Math.round(metrik.transfer.total / 1024),
      jumlahScript: metrik.transfer.jumlahScript,
      jumlahFont: metrik.transfer.jumlahFont,
    },
  };
}

async function periksaHeader() {
  const contoh = async (jalur) => {
    const r = await fetch(BASE + jalur);
    return {
      jalur,
      status: r.status,
      encoding: r.headers.get("content-encoding") || "(tanpa kompresi)",
      cache: r.headers.get("cache-control") || "(tidak ada)",
      tipe: (r.headers.get("content-type") || "").split(";")[0],
    };
  };
  const html = await (await fetch(BASE + "/aplikasi")).text();
  const aset = [];
  for (const m of html.matchAll(/\/_next\/static\/[^"' )]+\.(?:js|css)/g)) aset.push(m[0]);
  const unik = [...new Set(aset)];
  const hasil = [await contoh("/aplikasi"), await contoh("/")];
  for (const a of unik.slice(0, 3)) hasil.push(await contoh(a));
  const media = await (await fetch(BASE + "/aplikasi")).text();
  const font = media.match(/\/_next\/static\/media\/[^"' )]+\.woff2/);
  if (font) hasil.push(await contoh(font[0]));
  hasil.push(await contoh("/icon-192.png"));
  hasil.push(await contoh("/sw.js"));
  return hasil;
}

const browser = await puppeteer.launch({
  executablePath: EDGE,
  headless: "new",
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
});

const laporan = { waktu: new Date().toISOString(), base: BASE, halaman: {}, header: null };
for (const { nama, jalur } of HALAMAN) {
  const sampel = [];
  for (let i = 0; i < ULANG; i += 1) sampel.push(await ukurSekali(browser, jalur));
  const ambil = (k) => median(sampel.map((s) => s[k]));
  const last = sampel[sampel.length - 1];
  laporan.halaman[nama] = {
    jalur,
    lcp: ambil("lcp"),
    fcp: ambil("fcp"),
    fp: ambil("fp"),
    cls: ambil("cls"),
    tbt: ambil("tbt"),
    longtask: ambil("longtask"),
    dcl: ambil("dcl"),
    load: ambil("load"),
    muatMs: ambil("muatMs"),
    interaksi: ambil("interaksi"),
    kb: last.kb,
    sampel: sampel.map((s) => ({ lcp: s.lcp, cls: s.cls, tbt: s.tbt, interaksi: s.interaksi })),
  };
}
laporan.header = await periksaHeader();
await browser.close();

fs.writeFileSync(KELUARAN, JSON.stringify(laporan, null, 2));

const baris = (k, v) => k.padEnd(16) + v;
console.log("Audit performa ditulis ke " + KELUARAN);
console.log("Kondisi: 390x844 @2x, CPU 4x lebih lambat, Slow 4G. Median dari " + ULANG + " muat.\n");
for (const [nama, h] of Object.entries(laporan.halaman)) {
  console.log(nama.toUpperCase());
  console.log(baris("  LCP", h.lcp + " ms"));
  console.log(baris("  FCP", h.fcp + " ms"));
  console.log(baris("  CLS", String(h.cls)));
  console.log(baris("  TBT", h.tbt + " ms (" + h.longtask + " long task)"));
  console.log(baris("  DOMContent", h.dcl + " ms"));
  console.log(baris("  Load", h.load + " ms"));
  console.log(baris("  Respons klik", h.interaksi + " ms (klik tab sampai 2 frame)"));
  console.log(baris("  JS", h.kb.js + " KB (" + h.kb.jumlahScript + " berkas)"));
  console.log(baris("  CSS", h.kb.css + " KB"));
  console.log(baris("  Font", h.kb.font + " KB (" + h.kb.jumlahFont + " berkas)"));
  console.log(baris("  Total", h.kb.total + " KB"));
  console.log("");
}
console.log("HEADER");
for (const h of laporan.header) {
  console.log(
    "  " + h.jalur.slice(0, 52).padEnd(54) + String(h.status).padEnd(4) + h.encoding.padEnd(20) + h.cache
  );
}
