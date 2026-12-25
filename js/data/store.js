// Pintu tunggal data: memilih backend online (Supabase) atau demo (localStorage).
import { SUPABASE_URL, SUPABASE_ANON_KEY } from '../config.js?v=20261225-1';
import { siapkan, tautkanRonda, lengkapiRonda, lengkapiIpl, jepitMulai } from '../lib/logic.js?v=20261225-1';
import { hariIniWIB, urutRumah } from '../lib/util.js?v=20261225-1';

export const ONLINE = /^https?:\/\/\S+$/.test(SUPABASE_URL) && SUPABASE_ANON_KEY.length > 20 && !/YOUR|ISI|xxxx/i.test(SUPABASE_URL + SUPABASE_ANON_KEY);
export const store = { db: null, peran: null, nama: '', backend: null };

export async function mulaiStore() {
  store.backend = ONLINE ? await (await import('./online.js?v=20261225-1')).buat() : await (await import('./demo.js?v=20261225-1')).buat();
}
export const hariIni = () => store.backend?.hariIni?.() ?? hariIniWIB();

export async function muatData() {
  const d = await store.backend.data();
  if (!d?.ok) { store.db = null; store.peran = null; return false; }
  // Database yang belum menjalankan migrasi-jadwal-ronda.sql belum mengirim `jadwal`.
  d.ronda_siap = !!d.jadwal; lengkapiRonda(d);
  // Begitu pula `rincian_ipl` dari migrasi-rincian-ipl.sql.
  d.rincian_siap = !!d.rincian_ipl; lengkapiIpl(d);
  // Pembayaran yang dicatat saat alamat masih kosong memakai alamat yang dilengkapi kemudian.
  const rumah = new Map(d.warga.map((w) => [w.id, w.no_rumah])); for (const i of d.ipl) i.no_rumah ||= rumah.get(i.warga_id);
  d.warga.sort(urutRumah); for (const w of d.warga) w.mulai_ipl = jepitMulai(w.mulai_ipl, d);
  store.db = siapkan(tautkanRonda(d)); store.peran = d.peran; store.nama = d.nama;
  return true;
}
export const rpc = (nama, args = {}) => store.backend.rpc(nama, args);
export async function keluar() { await store.backend.keluar(); store.db = null; store.peran = null; }

// Hak akses tampilan. Batas sebenarnya dijaga RPC di supabase/schema.sql.
const salahSatu = (...p) => p.includes(store.peran);
export const adalahAdmin = () => salahSatu('master_admin');
export const bolehKeuangan = () => salahSatu('master_admin', 'bendahara');
export const bolehWarga = () => salahSatu('master_admin', 'rt');
export const bolehRincian = () => salahSatu('master_admin', 'rt');
export const bolehRonda = () => salahSatu('master_admin', 'rt');
