import type { SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

// Batas waktu tiap panggilan jaringan agar permintaan tidak menggantung.
const BATAS_WAKTU_MS = 10000;

let klien: Promise<SupabaseClient | null> | null = null;

// Cek konfigurasi tanpa memuat paket Supabase.
export function supabaseSiap(): boolean {
  return Boolean(url && anonKey);
}

// Klien dimuat saat pertama dibutuhkan supaya paket Supabase tidak ikut render awal.
export function ambilSupabase(): Promise<SupabaseClient | null> {
  if (!url || !anonKey) return Promise.resolve(null);
  if (!klien) {
    klien = import("@supabase/supabase-js")
      .then(({ createClient }) =>
        createClient(url, anonKey, {
          auth: {
            persistSession: true,
            autoRefreshToken: true,
            detectSessionInUrl: false,
          },
          global: {
            fetch: (input, init) => {
              const batas =
                typeof AbortSignal !== "undefined" && "timeout" in AbortSignal
                  ? AbortSignal.timeout(BATAS_WAKTU_MS)
                  : undefined;
              return fetch(input, { ...init, signal: init?.signal ?? batas });
            },
          },
        })
      )
      .catch(() => null);
  }
  return klien;
}
