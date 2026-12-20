// Samarkan alamat email untuk tampilan UI: "alwan@gmail.com" -> "al***@gmail.com".
// Email asli tetap dipakai untuk permintaan ke Supabase; hanya teks tampilannya yang disamarkan.
export function samarkanEmail(email: string): string {
  const bersih = email.trim();
  const at = bersih.lastIndexOf("@");
  if (at <= 0) return bersih;
  const lokal = bersih.slice(0, at);
  const domain = bersih.slice(at + 1);
  const awal = lokal.length <= 2 ? lokal.slice(0, 1) : lokal.slice(0, 2);
  return awal + "***@" + domain;
}
