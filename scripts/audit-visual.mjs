/*
 * Audit visual (baseline & regresi).
 *
 * Menjalankan aplikasi di beberapa lebar layar dan dua tema, lalu mengukur:
 * jumlah elemen bergaris, overflow horizontal, posisi navigasi, radius yang
 * dipakai, keluarga font, serta kontras knob sakelar tema.
 *
 * Prasyarat: build sudah jalan di `next start` (default port 4320).
 *
 *   node scripts/audit-visual.mjs
 *   BASE=http://localhost:4320 node scripts/audit-visual.mjs
 *
 * Butuh puppeteer-core + Edge. Di mesin pengembang:
 *   npm i -D puppeteer-core
 *
 * Hasil ditulis ke scripts/audit-visual.json.
 */
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);

const BASE = process.env.BASE || "http://localhost:4320";
const EDGE =
  process.env.CHROME_PATH || "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const KELUARAN = process.env.OUT || path.join(import.meta.dirname, "audit-visual.json");

/*
 * Cari puppeteer-core: di proyek dulu, lalu di folder yang ditunjuk
 * PUPPETEER_DIR (misalnya unduhan terpisah supaya tidak menambah dependensi
 * proyek hanya demi skrip audit ini).
 */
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
  console.error(
    "puppeteer-core tidak ditemukan.\n" +
      "Pilih salah satu:\n" +
      "  npm i -D puppeteer-core\n" +
      "  atau set PUPPETEER_DIR ke folder yang berisi node_modules/puppeteer-core"
  );
  process.exit(1);
}

const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "*",
  "access-control-allow-methods": "GET,POST,PATCH,OPTIONS",
};

/* Supabase dipalsukan supaya dashboard bisa dirender tanpa akun asli. */
async function siapkan(page) {
  await page.setRequestInterception(true);
  page.on("request", (req) => {
    const url = req.url();
    if (!url.includes("supabase.co")) return req.continue();
    if (req.method() === "OPTIONS") return req.respond({ status: 204, headers: CORS, body: "" });
    if (url.includes("/rest/v1/user_data"))
      return req.respond({
        status: 200,
        contentType: "application/json",
        headers: { ...CORS, "content-range": "*/0" },
        body: "[]",
      });
    return req.respond({ status: 200, contentType: "application/json", headers: CORS, body: "{}" });
  });
}

const sesi = () => {
  const now = Math.floor(Date.now() / 1000);
  return {
    access_token:
      "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIwMDAwMDAwMC0wMDAwLTAwMDAtMDAwMC0wMDAwMDAwMDAwMDEiLCJlbWFpbCI6ImRlbW9Aa2Vsb2xhLnRlc3QiLCJleHAiOjQwNzA5MDg4MDB9.x",
    token_type: "bearer",
    expires_in: 3600,
    expires_at: now + 2592000,
    refresh_token: "r",
    user: {
      id: "00000000-0000-0000-0000-000000000001",
      aud: "authenticated",
      role: "authenticated",
      email: "demo@kelola.test",
      user_metadata: { nama: "Demo" },
    },
  };
};

const tgl = (maju) => {
  const d = new Date();
  d.setDate(d.getDate() - maju);
  return d.toISOString().slice(0, 10);
};

const KATEGORI = ["Makanan & Minuman", "Transportasi", "Belanja", "Tagihan & Utilitas", "Hiburan"];
const KETERANGAN = ["Kopi pagi", "Ojek online", "Belanja bulanan", "Token listrik", "Nonton"];
const JUMLAH = [45000, 28000, 125000, 320000, 68000];

function dataContoh() {
  const transaksi = [];
  for (let i = 0; i < 26; i++)
    transaksi.push({
      id: "k" + i,
      tanggal: tgl(i),
      jenis: "keluar",
      jumlah: JUMLAH[i % 5],
      keterangan: KETERANGAN[i % 5],
      kategori: KATEGORI[i % 5],
      akun: "E-Wallet",
    });
  transaksi.push({
    id: "g1",
    tanggal: tgl(12),
    jenis: "masuk",
    jumlah: 9500000,
    keterangan: "Gaji bulanan",
    kategori: "Gaji",
    akun: "Bank",
  });
  return {
    transaksi,
    aset: [
      { id: "a1", nama: "Tabungan darurat", nilai: 12000000, jenis: "Kas & tabungan" },
      { id: "a2", nama: "Reksa dana pasar uang", nilai: 4500000, jenis: "Investasi" },
    ],
    utang: [{ id: "u1", nama: "Cicilan motor", nilai: 3000000, cicilan: 500000, tenggat: null }],
    anggaran: { "Makanan & Minuman": 1500000, Transportasi: 600000, Belanja: 800000 },
    tujuan: [
      { id: "t1", nama: "Dana darurat", target: 20000000, terkumpul: 6000000, tenggat: null },
      { id: "t2", nama: "Laptop baru", target: 15000000, terkumpul: 2500000, tenggat: null },
    ],
  };
}

/* Dijalankan di dalam halaman. Harus mandiri: tidak boleh menutup variabel luar. */
function ukur() {
  const terlihat = (el) =>
    el.offsetParent !== null || getComputedStyle(el).position === "fixed";
  const semua = [...document.querySelectorAll("body *")].filter(terlihat);

  const bergaris = [];
  for (const el of semua) {
    const cs = getComputedStyle(el);
    const sisi = ["Top", "Right", "Bottom", "Left"];
    const lebar = sisi.map((k) => parseFloat(cs["border" + k + "Width"]) || 0);
    if (lebar.some((v) => v > 0) && cs.borderStyle !== "none") {
      const kelas =
        typeof el.className === "string" && el.className.trim()
          ? "." + el.className.trim().split(/\s+/).join(".")
          : "";
      bergaris.push((el.tagName.toLowerCase() + kelas).slice(0, 70));
    }
  }

  const radius = {};
  for (const el of semua) {
    const r = getComputedStyle(el).borderTopLeftRadius;
    if (r && r !== "0px") radius[r] = (radius[r] || 0) + 1;
  }

  const font = {};
  for (const el of semua) {
    const f = getComputedStyle(el).fontFamily.split(",")[0].replace(/["']/g, "").trim();
    font[f] = (font[f] || 0) + 1;
  }

  const nav = document.querySelector(".nav-main");
  const navRect = nav ? nav.getBoundingClientRect() : null;
  const konten = document.querySelector("main#konten-utama");
  const kontenRect = konten ? konten.getBoundingClientRect() : null;

  /*
   * Bilah bawah memang menumpang di atas halaman, jadi tumpang-tindih dengan
   * <main> saat halaman di posisi atas itu wajar. Yang diukur: setelah digulir
   * sampai dasar, masih adakah teks yang tertutup bilah? Itu baru pelanggaran.
   */
  let tertutup = 0;
  let contohTertutup = [];
  if (navRect && getComputedStyle(nav).position === "fixed") {
    const gulirAwal = window.scrollY;
    window.scrollTo(0, document.documentElement.scrollHeight);
    const navKini = nav.getBoundingClientRect();
    for (const el of semua) {
      if (nav.contains(el) || el.contains(nav)) continue;
      // Tombol Catat (FAB) bagian dari navigasi meski di ponsel dirender di luar <nav>.
      if (el.closest("#nav-catat")) continue;
      if (el.tagName === "MAIN" || el.tagName === "HTML" || el.tagName === "BODY") continue;
      const cs = getComputedStyle(el);
      if (cs.position === "fixed" || cs.position === "absolute") continue;
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      if (r.bottom <= navKini.top) continue;
      const teksSendiri = [...el.childNodes].some(
        (n) => n.nodeType === 3 && n.textContent.trim().length > 1
      );
      if (!teksSendiri) continue;
      tertutup++;
      if (contohTertutup.length < 4) {
        contohTertutup.push(
          el.tagName.toLowerCase() +
            (typeof el.className === "string" && el.className.trim()
              ? "." + el.className.trim().split(/\s+/).join(".")
              : "")
        );
      }
    }
    window.scrollTo(0, gulirAwal);
  }

  const ruangBawah =
    konten && navRect && getComputedStyle(nav).position === "fixed"
      ? {
          paddingBawahMain: getComputedStyle(konten).paddingBottom,
          paddingBawahFooter: document.querySelector("footer.site")
            ? getComputedStyle(document.querySelector("footer.site")).paddingBottom
            : null,
          tinggiNav: Math.round(navRect.height),
        }
      : null;

  const hero = document.querySelector(".hero-balance");
  const heroCs = hero ? getComputedStyle(hero) : null;
  const label = document.querySelector(".sakelar-tema__label");
  const knob = document.querySelector(".sakelar-tema__tombol");
  const labelCs = label ? getComputedStyle(label) : null;
  const knobCs = knob ? getComputedStyle(knob) : null;

  return {
    overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    bergaris: bergaris.length,
    contohGaris: bergaris.slice(0, 8),
    radius,
    font,
    nav: navRect
      ? {
          bottom: Math.round(window.innerHeight - navRect.bottom),
          top: Math.round(navRect.top),
          tinggi: Math.round(navRect.height),
          tabs: [...document.querySelectorAll(".nav-main a")].map((a) =>
            Math.round(a.getBoundingClientRect().width)
          ),
        }
      : null,
    navMenutupiKonten: tertutup > 0,
    elemenTertutup: tertutup,
    contohTertutup,
    ruangBawah,
    heroFont: heroCs
      ? { family: heroCs.fontFamily.split(",")[0], size: heroCs.fontSize }
      : null,
    toggle: labelCs
      ? { track: labelCs.backgroundColor, knob: knobCs.backgroundColor, knobLeft: knobCs.left }
      : null,
  };
}

const SUMBER_UKUR = ukur.toString();
const ukurSekarang = () => `${SUMBER_UKUR}; ukur()`;

const browser = await puppeteer.launch({
  executablePath: EDGE,
  headless: "new",
  args: ["--no-sandbox", "--hide-scrollbars"],
});

const hasil = {};

for (const tema of ["light", "dark"]) {
  for (const lebar of [360, 390, 768, 1024, 1440]) {
    const page = await browser.newPage();
    await page.setViewport({ width: lebar, height: 900, deviceScaleFactor: 1 });
    await siapkan(page);

    await page.goto(BASE + "/aplikasi", { waitUntil: "domcontentloaded" });
    await page.evaluate(
      (tema, sesi, contoh) => {
        document.documentElement.dataset.theme = tema;
        localStorage.setItem("kelola-uang-tema", tema);
        localStorage.setItem("sb-evtsiidkxnsyegfwilyy-auth-token", JSON.stringify(sesi));
        localStorage.setItem("kelola-uang-pemilik", sesi.user.id);
        localStorage.setItem("kelola-uang-transaksi-v1", JSON.stringify(contoh.transaksi));
        localStorage.setItem("kelola-uang-aset-v1", JSON.stringify(contoh.aset));
        localStorage.setItem("kelola-uang-utang-v1", JSON.stringify(contoh.utang));
        localStorage.setItem("kelola-uang-anggaran-v1", JSON.stringify(contoh.anggaran));
        localStorage.setItem("kelola-uang-tujuan-v1", JSON.stringify(contoh.tujuan));
      },
      tema,
      sesi(),
      dataContoh()
    );
    await page.reload({ waitUntil: "networkidle0" });
    await new Promise((r) => setTimeout(r, 1800));

    const kunci = `${tema}-${lebar}`;
    const perTab = {};

    for (const tab of ["ringkasan", "anggaran", "tujuan", "kekayaan"]) {
      await page.evaluate((nama) => {
        const a = [...document.querySelectorAll(".nav-main a")].find((x) =>
          (x.getAttribute("href") || "").endsWith("lihat-" + nama)
        );
        if (a) a.click();
      }, tab);
      await new Promise((r) => setTimeout(r, 450));
      perTab[tab] = await page.evaluate(ukurSekarang());
    }

    await page.evaluate(() => {
      const a = [...document.querySelectorAll(".nav-main a")].find((x) =>
        (x.getAttribute("href") || "").endsWith("lihat-ringkasan")
      );
      if (a) a.click();
    });
    await new Promise((r) => setTimeout(r, 400));
    await page.evaluate(() => {
      const el = [...document.querySelectorAll("a,button")].find((e) =>
        /riwayat transaksi/i.test(e.textContent || "")
      );
      if (el) el.click();
    });
    await new Promise((r) => setTimeout(r, 700));
    perTab.transaksi = await page.evaluate(ukurSekarang());

    const halamanAuth = await browser.newPage();
    await halamanAuth.setViewport({ width: lebar, height: 900 });
    await siapkan(halamanAuth);
    await halamanAuth.goto(BASE + "/aplikasi", { waitUntil: "domcontentloaded" });
    await halamanAuth.evaluate((tema) => {
      document.documentElement.dataset.theme = tema;
      localStorage.setItem("kelola-uang-tema", tema);
      localStorage.removeItem("sb-evtsiidkxnsyegfwilyy-auth-token");
      localStorage.removeItem("kelola-uang-pemilik");
    }, tema);
    await halamanAuth.reload({ waitUntil: "networkidle0" });
    await new Promise((r) => setTimeout(r, 1200));
    perTab.auth = await halamanAuth.evaluate(`${SUMBER_UKUR}
      (() => ({
        ...ukur(),
        kartu: (() => {
          const k = document.querySelector(".auth-kartu");
          if (!k) return null;
          const r = k.getBoundingClientRect();
          return {
            top: Math.round(r.top),
            left: Math.round(r.left),
            width: Math.round(r.width),
            vh: window.innerHeight,
          };
        })(),
        placeholder: [...document.querySelectorAll("input")]
          .map((i) => i.placeholder)
          .filter(Boolean),
      }))()`);

    hasil[kunci] = perTab;
    await halamanAuth.close();
    await page.close();
  }
}

fs.writeFileSync(KELUARAN, JSON.stringify(hasil, null, 2), "utf8");

console.log(`Audit ditulis ke ${KELUARAN}\n`);
console.log("lebar        tab  garis  overflow  navTop  navTinggi  tertutup  tab-tab");
for (const [kunci, tabList] of Object.entries(hasil)) {
  const ringkas = tabList.ringkasan;
  const garis = Object.values(tabList).reduce((n, x) => n + x.bergaris, 0);
  const overflow = Math.max(...Object.values(tabList).map((x) => x.overflowX));
  const tertutup = Math.max(...Object.values(tabList).map((x) => x.elemenTertutup || 0));
  console.log(
    kunci.padEnd(12) +
      String(ringkas.nav?.tabs.length ?? 0).padStart(3) +
      String(garis).padStart(8) +
      String(overflow).padStart(10) +
      String(ringkas.nav?.top ?? "-").padStart(8) +
      String(ringkas.nav?.tinggi ?? "-").padStart(11) +
      String(tertutup).padStart(10) +
      "  " +
      (ringkas.nav?.tabs.join(",") ?? "-")
  );
}

await browser.close();
