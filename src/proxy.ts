/* Proxy: menerbitkan nonce untuk halaman /aplikasi.
 *
 * Halaman yang memegang data pengguna memakai CSP ketat tanpa 'unsafe-inline'
 * pada skrip. Nonce baru dibuat di setiap permintaan dan disisipkan Next ke
 * setiap tag skrip yang dikelolanya, termasuk skrip bootstrap dan skrip
 * hidrasi. Karena nonce bergantung pada permintaan, /aplikasi dirender
 * dinamis; halaman pemasaran tetap statis dan memakai header dari
 * next.config.ts.
 *
 * Catatan soal tahap laporan: Next hanya membaca nonce dari header
 * Content-Security-Policy yang ditegakkan, bukan dari -Report-Only. Kalau
 * kebijakan ketat dikirim sebagai Report-Only, tidak satu pun tag skrip diberi
 * nonce, sehingga laporannya berisi pelanggaran palsu dan tidak berguna.
 * Karena itu uji coba dilakukan di pratinjau lokal dengan penegakan penuh dan
 * hitungan pelanggaran nol, bukan lewat laporan produksi yang menyesatkan.
 *
 * style-src tetap memuat 'unsafe-inline' karena React menulis atribut style
 * pada beberapa elemen. Itu tidak membuka eksekusi skrip.
 */

import { NextResponse, type NextRequest } from "next/server";

/* connect-src memuat domain Supabase untuk sesi, REST, dan Realtime. */
const DIRETIF = [
  "default-src 'self'",
  "connect-src 'self' https://*.supabase.co wss://*.supabase.co",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "media-src 'self' blob:",
  "manifest-src 'self'",
  "worker-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "upgrade-insecure-requests",
];

function cspDenganNonce(nonce: string): string {
  return DIRETIF.concat([
    "script-src 'self' 'nonce-" + nonce + "' 'strict-dynamic'",
    "style-src 'self' 'unsafe-inline' 'nonce-" + nonce + "'",
  ]).join("; ");
}

export function proxy(permintaan: NextRequest): NextResponse {
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const kebijakan = cspDenganNonce(nonce);

  const kepalaPermintaan = new Headers(permintaan.headers);
  kepalaPermintaan.set("x-nonce", nonce);
  /* Next membaca nonce dari header permintaan ini saat merender. */
  kepalaPermintaan.set("content-security-policy", kebijakan);

  const jawaban = NextResponse.next({ request: { headers: kepalaPermintaan } });
  /* Hanya header tegak. Ganti nama header ini menjadi -Report-Only justru
     mematikan penyisipan nonce (lihat catatan di atas). */
  jawaban.headers.set("Content-Security-Policy", kebijakan);
  return jawaban;
}

export const config = {
  /* Hanya halaman /aplikasi. Aset statis dan API tidak perlu nonce. */
  matcher: ["/aplikasi"],
};
