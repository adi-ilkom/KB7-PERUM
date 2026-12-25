// Jam WIB berjalan dan sapaan menurut waktu. jam() dipakai di dalam portal, waktuMasuk() di halaman masuk.
import { html, tglHari, hariIniWIB, kini, pukulWIB as pukul, jamMelompat } from './util.js?v=20261225-23';

export const teksJam = (d = kini()) => `${tglHari(hariIniWIB(d))} • ${pukul(d)} WIB`;
export function teksSapaan(d = kini()) {
  const j = Number(pukul(d).slice(0, 2));
  return `Selamat ${j >= 4 && j < 11 ? 'pagi' : j >= 11 && j < 15 ? 'siang' : j >= 15 && j < 18 ? 'sore' : 'malam'}, Warga Blok C`;
}
export const jam = (kelas = '') => html`<p class="jam ${kelas}"><span class="titik" aria-hidden="true"></span><time data-jam>${teksJam()}</time></p>`;
/** Kepala halaman masuk: sapaan diam, tanggal, lalu jam digital di kotaknya sendiri. */
export const waktuMasuk = () => { const d = kini(); return html`<div class="waktu-masuk"><p class="sapaan" data-sapaan>${teksSapaan(d)}</p><p class="tanggal" data-tanggal>${tglHari(hariIniWIB(d))}</p><p class="jam-digital"><span class="titik" aria-hidden="true"></span><time data-pukul>${pukul(d)}</time><span class="wib">WIB</span></p></div>`; };
const isi = (el, t) => { if (el.textContent !== t) el.textContent = t; };
function detak() {
  const d = kini(), j = teksJam(d), s = teksSapaan(d);
  document.querySelectorAll('[data-jam]').forEach((e) => isi(e, j)); document.querySelectorAll('[data-sapaan]').forEach((e) => isi(e, s));
  document.querySelectorAll('[data-tanggal]').forEach((e) => isi(e, tglHari(hariIniWIB(d)))); document.querySelectorAll('[data-pukul]').forEach((e) => isi(e, pukul(d)));
}
let berjalan = false;
/** Berdetak tepat di pergantian detik agar tidak ada detik yang terlewat. */
export function jalankanJam(saatMelompat) {
  if (berjalan) return; berjalan = true;
  const lagi = () => setTimeout(() => { if (jamMelompat()) saatMelompat?.(); detak(); lagi(); }, 1005 - Date.now() % 1000);
  lagi(); document.addEventListener('visibilitychange', () => { if (!document.hidden) detak(); });
}
