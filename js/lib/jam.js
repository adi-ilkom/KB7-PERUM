// Jam WIB berjalan. jam() dipakai di dalam portal, waktuMasuk() di halaman masuk.
import { html, tglHari, hariIniWIB, kini, pukulWIB as pukul, jamMelompat } from './util.js?v=20261225-27';

export const teksJam = (d = kini()) => `${tglHari(hariIniWIB(d))} • ${pukul(d)} WIB`;
export const jam = (kelas = '') => html`<p class="jam ${kelas}"><span class="titik" aria-hidden="true"></span><time data-jam>${teksJam()}</time></p>`;
/** Kepala halaman masuk: judul portal, tanggal, lalu jam digital di kotaknya sendiri. */
export const waktuMasuk = () => { const d = kini(); return html`<div class="waktu-masuk"><h2 class="judul-masuk">Portal Warga</h2><p class="tanggal" data-tanggal>${tglHari(hariIniWIB(d))}</p><p class="jam-digital"><span class="titik" aria-hidden="true"></span><time data-pukul>${pukul(d)}</time><span class="wib">WIB</span></p></div>`; };
const isi = (el, t) => { if (el.textContent !== t) el.textContent = t; };
function detak() {
  const d = kini(), j = teksJam(d);
  document.querySelectorAll('[data-jam]').forEach((e) => isi(e, j));
  document.querySelectorAll('[data-tanggal]').forEach((e) => isi(e, tglHari(hariIniWIB(d)))); document.querySelectorAll('[data-pukul]').forEach((e) => isi(e, pukul(d)));
}
let berjalan = false;
/** Berdetak tepat di pergantian detik agar tidak ada detik yang terlewat. */
export function jalankanJam(saatMelompat) {
  if (berjalan) return; berjalan = true;
  const lagi = () => setTimeout(() => { if (jamMelompat()) saatMelompat?.(); detak(); lagi(); }, 1005 - Date.now() % 1000);
  lagi(); document.addEventListener('visibilitychange', () => { if (!document.hidden) detak(); });
}
