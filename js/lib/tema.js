// Mode Terang / Gelap. Terang adalah bawaan; pilihan disimpan di browser.
// Nilai awal dipasang skrip kecil di index.html agar layar tidak berkedip.
import { html, ikon } from './util.js?v=20261225-21';

const KUNCI = 'kb7c_tema', akar = document.documentElement;
const gelap = () => akar.dataset.tema === 'gelap';
const label = () => `Ganti ke Mode ${gelap() ? 'Terang' : 'Gelap'}`;
export const tombolTema = (kelas = '') => html`<button type="button" class="tombol-ikon tombol-tema ${kelas}" data-act="tema" aria-label="${label()}" title="${label()}">${ikon('moon', 'w-5 h-5 ikon-bulan')}${ikon('sun', 'w-5 h-5 ikon-matahari')}</button>`;
function pasang(tema) {
  akar.dataset.tema = tema; warnaStatus();
  // Tombol diperbarui di tempat supaya isian yang sedang diketik tidak hilang.
  for (const b of document.querySelectorAll('[data-act=tema]')) { b.title = label(); b.setAttribute('aria-label', label()); }
}
/** Warna bilah status HP: menyatu dengan latar halaman masuk, atau dengan kepala portal yang navy di kedua mode. */
export function warnaStatus() {
  document.querySelector('meta[name=theme-color]').content = !document.body.classList.contains('login-locked') ? '#0D2447' : gelap() ? '#0D1D3A' : '#F4F7FB';
}
export function gantiTema() {
  const t = gelap() ? 'terang' : 'gelap'; pasang(t);
  try { localStorage.setItem(KUNCI, t); } catch { /* penyimpanan diblokir: berlaku sampai halaman ditutup */ }
}
window.addEventListener('storage', (e) => { if (e.key === KUNCI) pasang(e.newValue === 'gelap' ? 'gelap' : 'terang'); });
