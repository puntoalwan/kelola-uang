/* Registry pendengar: semua addEventListener di window/document lewat sini
   supaya bisa dilepas sekaligus saat destroy (aman StrictMode/remount). */

type Entri = {
  target: EventTarget;
  jenis: string;
  fn: EventListener;
  opsi?: AddEventListenerOptions | boolean;
};

let entri: Entri[] = [];

export function dengar(
  target: EventTarget,
  jenis: string,
  fn: EventListener,
  opsi?: AddEventListenerOptions | boolean
): void {
  target.addEventListener(jenis, fn, opsi);
  entri.push({ target, jenis, fn, opsi });
}

/* Lepas seluruh pendengar yang terdaftar. */
export function lepasSemua(): void {
  for (const e of entri) e.target.removeEventListener(e.jenis, e.fn, e.opsi);
  entri = [];
}
