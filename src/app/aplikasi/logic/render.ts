/* Dispatcher render per tampilan */

import { isiPilihanBulan } from './render-ringkasan';
import { renderSapaan, renderStat, renderGrafik, renderTren, renderWawasan } from './render-ringkasan';
import { renderTabel, renderKategori } from './render-panel';
import { renderTujuan, renderKekayaan, renderKesehatan, renderRingkasanTujuan } from './render-keuangan';

export { bacaFilter, terapkanFilter, isiPilihanBulan } from './render-ringkasan';
export { renderTabel, perbaruiPilihBar } from './render-panel';

function tampilanAktif(): string {
  const el = document.querySelector<HTMLElement>('.lihat:not([hidden])');
  return el ? el.id.replace('lihat-', '') : 'ringkasan';
}

export function renderTampilan(nama?: string): void {
  nama = nama || tampilanAktif();
  if (nama === 'ringkasan') {
    renderSapaan();
    renderStat();
    renderWawasan();
    renderGrafik();
    renderTren();
    renderKesehatan();
    renderRingkasanTujuan();
  } else if (nama === 'transaksi') {
    renderTabel();
  } else if (nama === 'anggaran') {
    renderKategori();
  } else if (nama === 'tujuan') {
    renderTujuan();
  } else if (nama === 'kekayaan') {
    renderKekayaan();
  }
}

export function render(): void {
  isiPilihanBulan();
  renderTampilan();
}
