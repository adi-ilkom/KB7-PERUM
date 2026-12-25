// Jam WIB berjalan dan sapaan menurut waktu, dipakai halaman masuk & dashboard.
import { html, tglHari, hariIniWIB, kini, pukulWIB as pukul } from './util.js?v=20261225-6';

const PUTARAN = 40; // detik untuk satu putaran teks berjalan
export const teksJam = (d = kini()) => `${tglHari(hariIniWIB(d))} • ${pukul(d)} WIB`;
export function teksSapaan(d = kini()) {
  const j = Number(pukul(d).slice(0, 2));
  return `Selamat ${j >= 4 && j < 11 ? 'pagi' : j >= 11 && j < 15 ? 'siang' : j >= 15 && j < 18 ? 'sore' : 'malam'}, Warga Blok C 😊`;
}
export const jam = (kelas = '') => html`<p class="jam ${kelas}"><span class="titik" aria-hidden="true"></span><time data-jam>${teksJam()}</time></p>`;
/** Dua kelompok identik bergeser bersamaan sehingga sambungannya tidak terlihat. */
export function sapaan() {
  const t = teksSapaan(), kelompok = html`<span class="sapaan-grup" aria-hidden="true">${[1, 2, 3].map(() => html`<span data-sapaan>${t}</span>`)}</span>`;
  // Jeda negatif menjaga posisi teks saat halaman masuk digambar ulang.
  return html`<div class="sapaan" style="--mulai:-${(Date.now() / 1000 % PUTARAN).toFixed(2)}s;--putaran:${PUTARAN}s"><span class="sr-only" data-sapaan>${t}</span>${kelompok}${kelompok}</div>`;
}
const isi = (el, t) => { if (el.textContent !== t) el.textContent = t; };
function detak() {
  const d = kini(), j = teksJam(d), s = teksSapaan(d);
  document.querySelectorAll('[data-jam]').forEach((e) => isi(e, j)); document.querySelectorAll('[data-sapaan]').forEach((e) => isi(e, s));
}
let berjalan = false;
/** Berdetak tepat di pergantian detik agar tidak ada detik yang terlewat. */
export function jalankanJam() {
  if (berjalan) return; berjalan = true;
  const lagi = () => setTimeout(() => { detak(); lagi(); }, 1005 - Date.now() % 1000);
  lagi(); document.addEventListener('visibilitychange', () => { if (!document.hidden) detak(); });
}
