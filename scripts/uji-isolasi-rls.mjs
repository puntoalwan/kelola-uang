/* Uji isolasi RLS dan kuota ekstrak terhadap Supabase yang sebenarnya.
 *
 * Kredensial TIDAK disimpan di repo. Skrip ini membaca:
 *   NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY  (dari env atau .env.local)
 *   UJI_A_EMAIL, UJI_A_PASSWORD                              (akun uji pertama)
 *   UJI_B_EMAIL, UJI_B_PASSWORD                              (akun uji kedua)
 *
 * Buat dua akun uji di dashboard Supabase (Authentication -> Users -> Add user,
 * centang "Auto Confirm User"), lalu jalankan dari PowerShell:
 *
 *   $env:UJI_A_EMAIL="a@contoh.test"; $env:UJI_A_PASSWORD="..." `
 *   $env:UJI_B_EMAIL="b@contoh.test"; $env:UJI_B_PASSWORD="..." `
 *   node scripts/uji-isolasi-rls.mjs
 *
 * Skrip hanya membuat, membaca, dan menghapus satu baris user_data milik akun A
 * sebagai penanda, lalu menghapusnya kembali di akhir. Tidak ada data lain yang
 * disentuh. Tanpa kredensial, skrip tetap menjalankan pemeriksaan yang bisa
 * dilakukan dengan anon key saja (fungsi kuota terpasang, tabel terkunci).
 */

import { readFileSync, existsSync } from "node:fs";

const hasil = [];
function catat(nama, lulus, keterangan) {
  hasil.push({ nama, lulus, keterangan });
  const tanda = lulus ? "LULUS" : "GAGAL";
  console.log(`[${tanda}] ${nama}${keterangan ? " :: " + keterangan : ""}`);
}

/* Baca .env.local bila variabel lingkungan belum diisi. */
function env(kunci) {
  if (process.env[kunci]) return process.env[kunci];
  if (!existsSync(".env.local")) return undefined;
  const baris = readFileSync(".env.local", "utf8").split(/\r?\n/);
  for (const b of baris) {
    if (b.startsWith(kunci + "=")) {
      return b.slice(kunci.length + 1).replace(/^["']|["']$/g, "").trim();
    }
  }
  return undefined;
}

const URL_BASE = env("NEXT_PUBLIC_SUPABASE_URL");
const ANON = env("NEXT_PUBLIC_SUPABASE_ANON_KEY");

if (!URL_BASE || !ANON) {
  console.error("NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY tidak ditemukan.");
  process.exit(2);
}

const KEPALA_ANON = { apikey: ANON, "content-type": "application/json" };

async function panggil(jalur, { method = "GET", token, body, prefer } = {}) {
  const kepala = { ...KEPALA_ANON };
  if (token) kepala.authorization = "Bearer " + token;
  else kepala.authorization = "Bearer " + ANON;
  if (prefer) kepala.prefer = prefer;
  const r = await fetch(URL_BASE + jalur, {
    method,
    headers: kepala,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const teks = await r.text();
  let data = null;
  try {
    data = teks ? JSON.parse(teks) : null;
  } catch {
    data = teks;
  }
  return { status: r.status, data };
}

async function masuk(email, password) {
  const r = await panggil("/auth/v1/token?grant_type=password", {
    method: "POST",
    body: { email, password },
  });
  if (r.status !== 200 || !r.data || !r.data.access_token) {
    const pesan = r.data && (r.data.error_description || r.data.msg || r.data.message);
    throw new Error("Gagal masuk sebagai " + email + ": " + (pesan || r.status));
  }
  return { token: r.data.access_token, id: r.data.user.id, email };
}

/* ---------- 1. Pemeriksaan tanpa akun ---------- */

const anonFungsi = await panggil("/rest/v1/rpc/naikkan_ekstrak", {
  method: "POST",
  body: { batas: 60, jendela_detik: 60 },
});
catat(
  "Fungsi naikkan_ekstrak terpasang",
  !(anonFungsi.data && anonFungsi.data.code === "PGRST202"),
  "status " + anonFungsi.status + ", kode " + (anonFungsi.data && anonFungsi.data.code ? anonFungsi.data.code : "-")
);
catat(
  "Anon ditolak memanggil naikkan_ekstrak",
  anonFungsi.status === 401 || anonFungsi.status === 403,
  "status " + anonFungsi.status
);

const anonTabel = await panggil("/rest/v1/ekstrak_kuota?select=user_id&limit=1");
catat(
  "Anon ditolak membaca ekstrak_kuota",
  anonTabel.status === 401 || anonTabel.status === 403,
  "status " + anonTabel.status
);

const anonData = await panggil("/rest/v1/user_data?select=user_id&limit=1");
catat(
  "Anon ditolak membaca user_data",
  anonData.status === 401 || anonData.status === 403,
  "status " + anonData.status
);

/* ---------- 2. Pemeriksaan dengan dua akun ---------- */

const aEmail = env("UJI_A_EMAIL");
const aPass = env("UJI_A_PASSWORD");
const bEmail = env("UJI_B_EMAIL");
const bPass = env("UJI_B_PASSWORD");

if (!aEmail || !aPass || !bEmail || !bPass) {
  console.log("\nKredensial akun uji belum diisi (UJI_A_* dan UJI_B_*), bagian dua akun dilewati.");
} else {
  const A = await masuk(aEmail, aPass);
  const B = await masuk(bEmail, bPass);
  catat("Dua akun bisa masuk", true, "A=" + A.id + " B=" + B.id);
  catat("Kedua akun berbeda", A.id !== B.id, "");

  try {
    /* Kuota: batas 0 harus menolak, batas besar harus mengizinkan. */
    const kuotaTolak = await panggil("/rest/v1/rpc/naikkan_ekstrak", {
      method: "POST",
      token: A.token,
      body: { batas: 0, jendela_detik: 60 },
    });
    catat(
      "Kuota: batas 0 menolak",
      kuotaTolak.status === 200 && kuotaTolak.data === false,
      "status " + kuotaTolak.status + ", data " + JSON.stringify(kuotaTolak.data)
    );

    const kuotaBoleh = await panggil("/rest/v1/rpc/naikkan_ekstrak", {
      method: "POST",
      token: A.token,
      body: { batas: 100000, jendela_detik: 60 },
    });
    catat(
      "Kuota: batas besar mengizinkan",
      kuotaBoleh.status === 200 && kuotaBoleh.data === true,
      "status " + kuotaBoleh.status + ", data " + JSON.stringify(kuotaBoleh.data)
    );

    const kuotaB = await panggil("/rest/v1/rpc/naikkan_ekstrak", {
      method: "POST",
      token: B.token,
      body: { batas: 100000, jendela_detik: 60 },
    });
    catat(
      "Kuota: akun B punya hitungan sendiri",
      kuotaB.status === 200 && kuotaB.data === true,
      "status " + kuotaB.status
    );

    /* Ekstrak_kuota tidak bisa dibaca langsung walau sudah masuk. */
    const kuotaLangsung = await panggil("/rest/v1/ekstrak_kuota?select=user_id&limit=1", {
      token: A.token,
    });
    catat(
      "Authenticated ditolak membaca ekstrak_kuota",
      kuotaLangsung.status === 401 || kuotaLangsung.status === 403,
      "status " + kuotaLangsung.status
    );

    /* Penanda milik A. */
    const penanda = "uji-rls-" + Date.now();
    const tulisA = await panggil("/rest/v1/user_data", {
      method: "POST",
      token: A.token,
      prefer: "return=representation,resolution=merge-duplicates",
      body: { user_id: A.id, data: { penanda }, updated_at: new Date().toISOString() },
    });
    catat(
      "A bisa menulis barisnya sendiri",
      tulisA.status === 200 || tulisA.status === 201,
      "status " + tulisA.status
    );

    const bacaA = await panggil("/rest/v1/user_data?select=data&user_id=eq." + A.id, {
      token: A.token,
    });
    const bacaAPunyaPenanda =
      Array.isArray(bacaA.data) && bacaA.data.some((r) => r.data && r.data.penanda === penanda);
    catat("A bisa membaca barisnya sendiri", bacaAPunyaPenanda, "status " + bacaA.status);

    /* Inti uji: B tidak boleh melihat, mengubah, atau menghapus baris A. */
    const bacaB = await panggil("/rest/v1/user_data?select=user_id,data&user_id=eq." + A.id, {
      token: B.token,
    });
    catat(
      "B tidak bisa membaca baris A",
      bacaB.status === 200 && Array.isArray(bacaB.data) && bacaB.data.length === 0,
      "status " + bacaB.status + ", jumlah " + (Array.isArray(bacaB.data) ? bacaB.data.length : "-")
    );

    const bacaSemuaB = await panggil("/rest/v1/user_data?select=user_id", { token: B.token });
    const hanyaMilikB =
      Array.isArray(bacaSemuaB.data) && bacaSemuaB.data.every((r) => r.user_id === B.id);
    catat(
      "B hanya melihat barisnya sendiri",
      bacaSemuaB.status === 200 && hanyaMilikB,
      "status " + bacaSemuaB.status + ", jumlah " + (Array.isArray(bacaSemuaB.data) ? bacaSemuaB.data.length : "-")
    );

    const ubahB = await panggil("/rest/v1/user_data?user_id=eq." + A.id, {
      method: "PATCH",
      token: B.token,
      prefer: "return=representation",
      body: { data: { penanda: "dibajak-" + penanda } },
    });
    catat(
      "B tidak bisa mengubah baris A",
      ubahB.status === 200 && Array.isArray(ubahB.data) && ubahB.data.length === 0,
      "status " + ubahB.status + ", terubah " + (Array.isArray(ubahB.data) ? ubahB.data.length : "-")
    );

    const hapusB = await panggil("/rest/v1/user_data?user_id=eq." + A.id, {
      method: "DELETE",
      token: B.token,
      prefer: "return=representation",
    });
    catat(
      "B tidak bisa menghapus baris A",
      hapusB.status === 200 && Array.isArray(hapusB.data) && hapusB.data.length === 0,
      "status " + hapusB.status + ", terhapus " + (Array.isArray(hapusB.data) ? hapusB.data.length : "-")
    );

    const sisipB = await panggil("/rest/v1/user_data", {
      method: "POST",
      token: B.token,
      body: { user_id: A.id, data: { penanda: "sisipan-b-" + penanda } },
    });
    catat(
      "B tidak bisa menulis atas nama A",
      sisipB.status === 401 || sisipB.status === 403,
      "status " + sisipB.status + ", kode " + (sisipB.data && sisipB.data.code ? sisipB.data.code : "-")
    );

    /* Baris A harus utuh setelah semua percobaan B. */
    const bacaAkhir = await panggil("/rest/v1/user_data?select=data&user_id=eq." + A.id, {
      token: A.token,
    });
    const utuh =
      Array.isArray(bacaAkhir.data) &&
      bacaAkhir.data.length === 1 &&
      bacaAkhir.data[0].data.penanda === penanda;
    catat("Baris A tetap utuh setelah percobaan B", utuh, "");
  } finally {
    const bersih = await panggil("/rest/v1/user_data?user_id=eq." + A.id, {
      method: "DELETE",
      token: A.token,
      prefer: "return=representation",
    });
    catat(
      "Baris uji A dibersihkan",
      bersih.status === 200,
      "status " + bersih.status + ", terhapus " + (Array.isArray(bersih.data) ? bersih.data.length : "-")
    );
  }
}

const gagal = hasil.filter((h) => !h.lulus);
console.log("\n" + (hasil.length - gagal.length) + "/" + hasil.length + " pemeriksaan lulus.");
if (gagal.length) process.exitCode = 1;
