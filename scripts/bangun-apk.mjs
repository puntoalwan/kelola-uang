/* Membungkus PWA Kelola Uang menjadi APK Android ter-signing lewat layanan
   cloud PWABuilder (mesin yang sama dengan pwabuilder.com, berbasis Bubblewrap).

   Jalankan satu perintah dari root proyek:
     node scripts/bungkus-apk.mjs

   Naikkan appVersion dan appVersionCode di bawah dulu untuk versi berikutnya.

   Catatan sandi: layanan men-generate sandi keystore sendiri meski dikirim
   dari sini; sandi yang benar ada di apk/rilis/signing-key-info.txt dan
   dua sumber di bawah mengabaikan sandi yang dikirim.

   Risiko: tidak menyentuh kode web sama sekali; semua keluaran jatuh ke
   folder apk/ yang diabaikan git (keystore, sandi, APK, AAB).

   Satu permintaan POST /generateApkZip menghasilkan ZIP berisi:
     - <nama>.apk  : APK ter-signing siap pasang
     - <nama>.aab  : bundle untuk project Play Store kalau suatu saat naik
     - assetlinks.json : relief digital asset links untuk domain hosting
     - signing.keystore + keterangan sandi : cadangan kunci rilis
*/

import { randomBytes } from "node:crypto";
import { writeFile, mkdir } from "node:fs/promises";

const LAYANAN = "https://pwabuilder-cloudapk.azurewebsites.net/generateApkZip";
const HOST = "https://kelola-uang-eta.vercel.app";

const sandi = randomBytes(18).toString("base64url");
const isi = {
  analysisId: null,
  appVersion: "1.0.0",
  appVersionCode: 1,
  backgroundColor: "#FAFAFA",
  display: "standalone",
  enableNotifications: false,
  enableSiteSettingsShortcut: true,
  fallbackType: "customtabs",
  host: HOST,
  iconUrl: HOST + "/icon-512.png",
  includeSourceCode: false,
  launcherName: "Kelola Uang",
  maskableIconUrl: HOST + "/icon-512.png",
  name: "Kelola Uang",
  navigationColor: "#FAFAFA",
  navigationColorDark: "#101012",
  orientation: "default",
  packageId: "app.kelolauang",
  signing: {
    file: null,
    alias: "kelola-uang",
    fullName: "Kelola Uang",
    organization: "Kelola Uang",
    organizationalUnit: "Pengembangan",
    countryCode: "ID",
    keyPassword: sandi,
    storePassword: sandi,
  },
  signingMode: "new",
  splashScreenFadeOutDuration: 300,
  startUrl: "/aplikasi",
  themeColor: "#FAFAFA",
  themeColorDark: "#101012",
  webManifestUrl: HOST + "/manifest.webmanifest",
};

const mulai = Date.now();
console.log("Mengirim permintaan build ke layanan PWABuilder...");
const respon = await fetch(LAYANAN, {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify(isi),
});

const tipe = respon.headers.get("content-type") || "";
if (!respon.ok || tipe.includes("text/html") || tipe.includes("text/plain")) {
  const pesan = await respon.text();
  console.error("Build gagal. status:", respon.status, "tipe:", tipe);
  console.error(pesan.slice(0, 900));
  process.exit(1);
}

const zip = await respon.arrayBuffer();
await mkdir("apk", { recursive: true });
const tujuan = "apk/paket-kelola-uang-1.0.0.zip";
await writeFile(tujuan, Buffer.from(zip));

// Catatan kunci: muncul di zip juga (next-steps), tapi simpan di sini agar
// bisa dibaca sebelum zip dibongkar. Folder apk/ diabaikan git.
await writeFile(
  "apk/kunci-signing.txt",
  [
    "Kredensial signing APK Kelola Uang versi 1.0.0",
    "Simpan berkas ini dan apk/signing.keystore di tempat aman.",
    "Key store file: signing.keystore (di dalam zip)",
    "Alias: kelola-uang",
    "Key store password: " + sandi,
    "Key password: " + sandi,
    "PackageId: app.kelolauang",
    "Host: " + HOST,
    "Dibuat: " + new Date().toISOString(),
  ].join("\r\n"),
  "utf8"
);

console.log("Selesai dalam", Math.round((Date.now() - mulai) / 1000), "detik.");
console.log("Zip:", tujuan, Math.round(zip.byteLength / 1024), "KB");
