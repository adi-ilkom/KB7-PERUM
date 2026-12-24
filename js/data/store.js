// Pintu tunggal data: memilih backend online (Supabase) atau demo (localStorage).
import { SUPABASE_URL, SUPABASE_ANON_KEY } from '../config.js';
import { siapkan } from '../lib/logic.js';
import { hariIniWIB, urutRumah } from '../lib/util.js';

export const ONLINE = /^https?:\/\/\S+$/.test(SUPABASE_URL) && SUPABASE_ANON_KEY.length > 20 && !/YOUR|ISI|xxxx/i.test(SUPABASE_URL + SUPABASE_ANON_KEY);
export const store = { db: null, peran: null, nama: '', backend: null };

export async function mulaiStore() {
  store.backend = ONLINE ? await (await import('./online.js')).buat() : await (await import('./demo.js')).buat();
}
export const hariIni = () => store.backend?.hariIni?.() ?? hariIniWIB();

export async function muatData() {
  const d = await store.backend.data();
  if (!d?.ok) { store.db = null; store.peran = null; return false; }
  d.warga.sort(urutRumah); store.db = siapkan(d); store.peran = d.peran; store.nama = d.nama;
  return true;
}
export const rpc = (nama, args = {}) => store.backend.rpc(nama, args);
export async function keluar() { await store.backend.keluar(); store.db = null; store.peran = null; }

/** Boleh mengubah keuangan, IPL, dan data warga. */
export const bolehKelola = () => store.peran === 'master_admin' || store.peran === 'bendahara';
export const adalahAdmin = () => store.peran === 'master_admin';
/** Pengurus mana pun: boleh kelola anggota ronda dan pengumuman, serta melihat Pengaturan. */
export const adalahPengurus = () => bolehKelola() || store.peran === 'rt';
export const bolehAbsen = () => store.peran === 'master_admin' || store.peran === 'rt';
