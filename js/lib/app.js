// Penghubung tampilan <-> data, dipasang oleh main.js.
import { store, rpc, muatData, hariIni } from '../data/store.js?v=20261225-10';
import { toast } from './ui.js?v=20261225-10';
import { bulanDari, tambahBulan } from './util.js?v=20261225-10';
export const app = { gambar() {}, pergi: (h) => { location.hash = '#/' + h; } };
/** Jalankan RPC lalu muat ulang data & layar. Galat dilempar ke pemanggil. */
export async function kerjakan(nama, args, pesan, aksi) {
  const h = await rpc(nama, args); await muatData(); app.gambar(); if (pesan) toast(pesan, 'ok', aksi); return h;
}
/** Tanggal isian bawaan: hari ini, tapi tidak sebelum pembukuan dimulai. */
export const tanggalInput = () => { const a = store.db.settings.periode_mulai + '-01'; return hariIni() < a ? a : hariIni(); };
export const bulanKini = () => bulanDari(tanggalInput());
export function daftarBulan() { const h = []; for (let b = bulanKini(); b >= store.db.settings.periode_mulai; b = tambahBulan(b, -1)) h.push(b); return h; }
export function daftarTahun() { const a = +store.db.settings.periode_mulai.slice(0, 4), z = +bulanKini().slice(0, 4) + 1; return Array.from({ length: z - a + 1 }, (_, i) => String(a + i)); }
