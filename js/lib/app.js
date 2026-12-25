// Penghubung tampilan <-> data, dipasang oleh main.js.
import { store, rpc, muatData, muatTahun, tahunSiap, hariIni } from '../data/store.js?v=20261225-23';
import { toast, kosong } from './ui.js?v=20261225-23';
import { html, bulanDari, tambahBulan } from './util.js?v=20261225-23';
export const app = { gambar() {}, pergi: (h) => { location.hash = '#/' + h; } };
/** Jalankan RPC lalu muat ulang data & layar. Galat dilempar ke pemanggil. */
export async function kerjakan(nama, args, pesan, aksi) {
  const h = await rpc(nama, args); await muatData(); app.gambar(); if (pesan) toast(pesan, 'ok', aksi); return h;
}
/** Hari ini, tapi tidak sebelum pembukuan dimulai. */
const hariBuku = () => { const a = store.db.settings.periode_mulai + '-01', h = hariIni(); return h < a ? a : h; };
/** Benar bila tahun sudah berganti sejak data terakhir dimuat. */
export const tahunBergeser = () => +hariBuku().slice(0, 4) !== store.db.lintas.tahun;
/** Tanggal isian bawaan. Selalu di dalam tahun berjalan kiriman server, karena hanya tahun itu yang pasti sudah dimuat. */
export const tanggalInput = () => { const h = hariBuku(), t = store.db.lintas.tahun, th = +h.slice(0, 4); return th > t ? `${t}-12-31` : th < t ? `${t}-01-01` : h; };
export const bulanKini = () => bulanDari(tanggalInput());
export const tahunKini = () => bulanKini().slice(0, 4);
/** Bulan-bulan pembukuan dalam satu tahun, terbaru dulu. Tahun berjalan berhenti di bulan ini. */
export function daftarBulan(tahun) {
  const awal = store.db.settings.periode_mulai, kini = bulanKini(), h = [];
  for (let b = tahun === kini.slice(0, 4) ? kini : tahun + '-12'; b >= awal && b.startsWith(tahun); b = tambahBulan(b, -1)) h.push(b); return h;
}
/** Pilihan tahun kiriman server. jenis: kas | ipl | ronda */
export function daftarTahun(jenis) { const [a, z] = store.db.lintas.daftar_tahun[jenis]; return Array.from({ length: z - a + 1 }, (_, i) => String(a + i)); }
/** Tahun yang diminta, atau tahun terdekat yang ada di daftar. */
export function tahunAda(jenis, tahun) { const [a, z] = store.db.lintas.daftar_tahun[jenis]; return String(Math.min(z, Math.max(a, +tahun || +tahunKini()))); }
const gagal = new Map();
/** Dipanggil saat menggambar: kosong bila data tahun itu sudah ada; bila belum, mulai memuat dan kembalikan tampilan tunggu. */
export function perluTahun(tahun) {
  const t = +tahun; store.perlu.add(t); if (tahunSiap(t)) return '';
  if (gagal.has(t)) return html`<div class="kartu">${kosong('circle-alert', `Data tahun ${t} gagal dimuat`, gagal.get(t), html`<button class="tombol tombol-garis mt-3" data-act="ulangTahun" data-t="${t}">Coba lagi</button>`)}</div>`;
  muatTahun(t).catch((e) => gagal.set(t, e.message)).then(() => app.gambar());
  return html`<div class="kartu" aria-busy="true">${kosong('calendar-days', `Memuat data tahun ${t}…`)}</div>`;
}
export const ulangTahun = (b) => { gagal.delete(+b.dataset.t); app.gambar(); };
