/* Verifikasi sesi di server untuk route API.

   Klien Supabase di berkas ini sengaja tidak menyimpan sesi dan tidak
   menyegarkan token: yang diverifikasi hanya token yang dibawa permintaan.
   Service role key tidak dipakai di mana pun, jadi RLS tetap berlaku untuk
   setiap kueri yang dijalankan atas nama pengguna. */

import type { SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export type HasilSesi =
  | { sah: true; userId: string; akses: SupabaseClient }
  | { sah: false; alasan: "tanpa-token" | "token-tidak-sah" | "belum-dikonfigurasi" };

/* Token dibaca dari header Authorization bentuk "Bearer <jwt>". */
export function ambilToken(permintaan: Request): string | null {
  const kepala = permintaan.headers.get("authorization");
  if (!kepala) return null;
  const cocok = /^Bearer\s+(\S+)$/i.exec(kepala.trim());
  return cocok ? cocok[1] : null;
}

/* Satu permintaan ke Supabase Auth untuk memastikan token masih berlaku.
   Klien hasil verifikasi dipakai lagi untuk RPC kuota supaya token ikut
   terbawa dan auth.uid() di database berisi pengguna sebenarnya. */
export async function verifikasiSesi(token: string | null): Promise<HasilSesi> {
  if (!token) return { sah: false, alasan: "tanpa-token" };
  if (!url || !anonKey) return { sah: false, alasan: "belum-dikonfigurasi" };

  const { createClient } = await import("@supabase/supabase-js");
  const klien = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: {
      headers: { Authorization: `Bearer ${token}` },
      fetch: (input, init) => {
        const batas =
          typeof AbortSignal !== "undefined" && "timeout" in AbortSignal
            ? AbortSignal.timeout(8000)
            : undefined;
        return fetch(input, { ...init, signal: init?.signal ?? batas });
      },
    },
  });

  try {
    const { data, error } = await klien.auth.getUser(token);
    if (error || !data.user) return { sah: false, alasan: "token-tidak-sah" };
    return { sah: true, userId: data.user.id, akses: klien };
  } catch {
    return { sah: false, alasan: "token-tidak-sah" };
  }
}
