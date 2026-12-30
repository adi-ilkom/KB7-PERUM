// Penghubung tampilan <-> data, dipasang oleh main.js.
import { akhirJadwal, jadwalAktif, awalCatat, JANGKAR_RONDA } from './logic.js?v=20261230-12';
import { store, rpc, muatData, muatTahun, tahunSiap, hariIni, kompensasiSiap } from '../data/store.js?v=20261230-12';
import { toast, kosong } from './ui.js?v=20261230-12';
import { html, bulanDari, tambahBulan, akhirBulan } from './util.js?v=20261230-12';
export const app = { gambar() {}, pergi: (h) => { location.hash = '#/' + h; } };
/** Jalankan RPC lalu muat ulang data & layar. Galat dilempar ke pemanggil. */
export async function kerjakan(nama, args, pesan, aksi) {
  let h;
  try { h = await rpc(nama, args); } catch (e) {
    if (!e.takPasti) throw e;
    // Jawaban hilang di jalan: server mungkin sudah menyimpan. Mengulang hanya aman bila server mengenali kode kirimannya.
    throw new Error(args?.p?.client_request_id && store.db?.settings.anti_dobel === true
      ? 'Jawaban server tidak sampai, jadi datanya mungkin sudah tersimpan. Periksa koneksi, lalu tekan tombol simpan lagi. Kiriman yang sama tidak akan tercatat dua kali.'
      : 'Jawaban server tidak sampai, jadi datanya mungkin sudah tersimpan. Muat ulang halaman dan periksa daftarnya dulu sebelum menyimpan lagi.');
  }
  // Mulai di sini data sudah tersimpan. Gagal menyegarkan tampilan tidak boleh terlihat seperti gagal menyimpan.
  try { await muatData(); } catch {
    toast('Sudah tersimpan, tetapi tampilan belum diperbarui karena koneksi terputus.', 'ok', { label: 'Muat ulang', klik: () => location.reload() }); return h;
  }
  app.gambar(); if (pesan) toast(pesan, 'ok', aksi); return h;
}
/** Hari ini, tapi tidak sebelum pembukuan dimulai. */
const hariBuku = () => { const a = store.db.settings.periode_mulai + '-01', h = hariIni(); return h < a ? a : h; };
/** Benar bila tahun sudah berganti sejak data terakhir dimuat. */
export const tahunBergeser = () => +hariBuku().slice(0, 4) !== store.db.lintas.tahun;
/** Tanggal isian bawaan. Selalu di dalam tahun berjalan kiriman server, karena hanya tahun itu yang pasti sudah dimuat. */
export const tanggalInput = () => { const a = awalCatat(store.db), h = hariBuku() < a ? a : hariBuku(), t = store.db.lintas.tahun, th = +h.slice(0, 4); return th > t ? `${t}-12-31` : th < t ? `${t}-01-01` : h; };
/** Kas Ronda berjalan sejak malam ronda pertama, terpisah dari pembukuan Kas Blok C yang baru mulai 11 Januari 2027. */
export const tanggalRonda = () => kompensasiSiap() ? hariIni() : tanggalInput();
export const awalRonda = () => kompensasiSiap() ? JANGKAR_RONDA : awalCatat(store.db);
export const bulanKini = () => bulanDari(tanggalInput());
/** Batas tanggal ke depan (12 bulan), sama dengan privat.batas_depan() di server. */
export const batasDepan = () => { const h = hariBuku(), b = tambahBulan(bulanDari(h), 12), z = akhirBulan(b); return z < `${b}-${h.slice(8)}` ? z : `${b}-${h.slice(8)}`; };
export const tahunKini = () => bulanKini().slice(0, 4);
/** Bulan-bulan pembukuan dalam satu tahun, terbaru dulu. Tahun berjalan berhenti di bulan ini. */
export function daftarBulan(tahun, dana = 'kas') {
  const ronda = dana === 'ronda' && kompensasiSiap(), awal = ronda ? bulanDari(JANGKAR_RONDA) : store.db.settings.periode_mulai, kini = ronda ? bulanDari(hariIni()) : bulanKini(), h = [];
  for (let b = tahun === kini.slice(0, 4) ? kini : tahun + '-12'; b >= awal && b.startsWith(tahun); b = tambahBulan(b, -1)) h.push(b); return h;
}
/** Tahun pertama dan terakhir kiriman server. Tahun ronda ikut sampai akhir jadwal resmi, yang bisa menyeberang ke tahun depan. */
function rentangTahun(jenis) { const d = store.db.lintas.daftar_tahun; if (jenis === 'kasRonda') return [kompensasiSiap() ? d.ronda[0] : d.kas[0], d.kas[1]]; const [a, z] = d[jenis]; return [a, jenis === 'ronda' ? Math.max(z, +akhirJadwal(store.db, jadwalAktif(store.db)).slice(0, 4)) : z]; }
/** Pilihan tahun. jenis: kas | ipl | ronda | kasRonda */
export function daftarTahun(jenis) { const [a, z] = rentangTahun(jenis); return Array.from({ length: z - a + 1 }, (_, i) => String(a + i)); }
/** Tahun yang diminta, atau tahun terdekat yang ada di daftar. */
export function tahunAda(jenis, tahun) { const [a, z] = rentangTahun(jenis); return String(Math.min(z, Math.max(a, +tahun || +tahunKini()))); }
const gagal = new Map();
/** Dipanggil saat menggambar: kosong bila data tahun itu sudah ada; bila belum, mulai memuat dan kembalikan tampilan tunggu. */
export function perluTahun(tahun) {
  const t = +tahun; store.perlu.add(t); if (tahunSiap(t)) return '';
  if (gagal.has(t)) return html`<div class="kartu">${kosong('circle-alert', `Data tahun ${t} gagal dimuat`, gagal.get(t), html`<button class="tombol tombol-garis mt-3" data-act="ulangTahun" data-t="${t}">Coba lagi</button>`)}</div>`;
  muatTahun(t).catch((e) => gagal.set(t, e.message)).then(() => app.gambar());
  return html`<div class="kartu" aria-busy="true">${kosong('calendar-days', `Memuat data tahun ${t}…`)}</div>`;
}
export const ulangTahun = (b) => { gagal.delete(+b.dataset.t); app.gambar(); };
