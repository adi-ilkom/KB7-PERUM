// Satu sumber waktu ronda untuk seluruh tampilan: tab Jadwal, kotak pembuka absensi, kartu Ronda Terdekat, dan lencana navigasi.
// Jamnya Asia/Jakarta dari jam portal (disamakan dengan server), bukan zona waktu perangkat. Aturan tahapnya di tahapRonda (logic.js).
import { html, ikon, pukulWIB, tambahHari } from './util.js?v=20261231-12';
import { malamBerikut, malamTerdekat, rondaAktif, tahapRonda } from './logic.js?v=20261231-12';
import { app } from './app.js?v=20261231-12';
import { store, hariIni, absensiBuka, bolehKasRonda } from '../data/store.js?v=20261231-12';

/** Absensi terakhir ikut di kiriman pertama server, jadi status malam ini sudah benar sebelum arsip tahunnya selesai dimuat. */
const sudahAbsen = (t) => store.db.lintas.absensi_terakhir === t || store.db.absensi.some((a) => a.tanggal === t);
export const tahap = (t) => tahapRonda(store.db, t, hariIni(), pukulWIB(), sudahAbsen(t));
/** Tanggal pertama yang malamnya belum selesai: hari ini, atau besok bila malam hari ini sudah selesai. */
const mulaiSorot = () => { const h = hariIni(); return tahap(h) === 'selesai' ? tambahHari(h, 1) : h; };
/** Malam yang disorot: malam ini selama masih berjalan, lalu malam berikutnya. Bisa berupa malam yang ditiadakan. */
export const malamSorot = () => malamTerdekat(store.db, mulaiSorot());
/** Regu yang tampil sebagai Ronda Terdekat: { tanggal, grup, tahap }, atau null bila jadwalnya belum ditetapkan. */
export const rondaTerdekat = () => { const m = rondaAktif(store.db) && malamBerikut(store.db, mulaiSorot()); return m ? { ...m, tahap: tahap(m.tanggal) } : null; };
export const TANDA_TAHAP = { mendatang: html`<span class="cap cap-emas">Terdekat</span>`, ronda: html`<span class="cap cap-ronda"><i class="titik-ronda" aria-hidden="true"></i>Sedang Ronda</span>`, menunggu: html`<span class="cap cap-menunggu">${ikon('clock', 'w-3.5 h-3.5')}Menunggu Absensi</span>`, selesai: html`<span class="cap">Selesai</span>` };
/** Setoran ronda yang menunggu konfirmasi; 0 bagi yang tidak mengelola Kas Ronda dan selama ronda dinonaktifkan. */
export const jumlahTitip = () => bolehKasRonda() && rondaAktif(store.db) ? store.db.lintas.titip.length : 0;

// Pemeriksa jam: hanya membaca jam, tidak meminta data. Berjalan selama halamannya terbuka dan ronda aktif, lalu berhenti sendiri.
let tanda = '', detak = 0, halaman = null;
const tandaKini = () => { const h = hariIni(); return `${h} ${tahap(h)} ${absensiBuka(h)}`; };
const berhenti = () => { clearInterval(detak); detak = 0; };
function periksa() {
  if (!store.db || !rondaAktif(store.db) || !halaman?.test(location.hash)) return berhenti();
  if (!document.querySelector('dialog[open]') && tanda !== tandaKini()) app.gambar();
}
/** Dipanggil setiap selesai menggambar. pola = bentuk alamat halamannya; `henti` = halaman ini sedang tidak perlu dipantau. */
export function pantauJam(pola, henti) {
  halaman = pola; if (henti || !rondaAktif(store.db)) return berhenti();
  tanda = tandaKini(); if (!detak) detak = setInterval(periksa, 5000);
}
addEventListener('hashchange', () => { if (!halaman?.test(location.hash)) berhenti(); });
document.addEventListener('visibilitychange', () => { if (detak && !document.hidden) periksa(); });
