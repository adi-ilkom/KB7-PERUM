// Pintu tunggal data: memilih backend online (Supabase) atau demo (localStorage).
import { SUPABASE_URL, SUPABASE_ANON_KEY } from '../config.js?v=20261225-2';
import { siapkan, tautkanRonda, lengkapiRonda, lengkapiIpl, jepitMulai, berhak, izinAkun, LABEL_PERAN } from '../lib/logic.js?v=20261225-2';
import { hariIniWIB, urutRumah } from '../lib/util.js?v=20261225-2';

export const ONLINE = /^https?:\/\/\S+$/.test(SUPABASE_URL) && SUPABASE_ANON_KEY.length > 20 && !/YOUR|ISI|xxxx/i.test(SUPABASE_URL + SUPABASE_ANON_KEY);
export const store = { db: null, peran: null, jabatan: '', permissions: null, nama: '', backend: null };

export async function mulaiStore() {
  store.backend = ONLINE ? await (await import('./online.js?v=20261225-2')).buat() : await (await import('./demo.js?v=20261225-2')).buat();
}
export const hariIni = () => store.backend?.hariIni?.() ?? hariIniWIB();

export async function muatData() {
  const d = await store.backend.data();
  if (!d?.ok) { store.db = null; store.peran = null; return false; }
  // Database yang belum menjalankan migrasi-jadwal-ronda.sql belum mengirim `jadwal`.
  d.ronda_siap = !!d.jadwal; lengkapiRonda(d);
  // Begitu pula `rincian_ipl` dari migrasi-rincian-ipl.sql.
  d.rincian_siap = !!d.rincian_ipl; lengkapiIpl(d);
  // Dan `izin` dari migrasi-akun-pengurus.sql; tanpa itu izin mengikuti tipe akunnya.
  d.akun_siap = !!d.izin; for (const a of d.staff) { a.permissions = izinAkun(a); a.jabatan ||= LABEL_PERAN[a.peran]; }
  // Pembayaran yang dicatat saat alamat masih kosong memakai alamat yang dilengkapi kemudian.
  const rumah = new Map(d.warga.map((w) => [w.id, w.no_rumah])); for (const i of d.ipl) i.no_rumah ||= rumah.get(i.warga_id);
  d.warga.sort(urutRumah); for (const w of d.warga) w.mulai_ipl = jepitMulai(w.mulai_ipl, d);
  store.db = siapkan(tautkanRonda(d)); store.peran = d.peran; store.nama = d.nama; store.permissions = d.izin || null; store.jabatan = d.jabatan || LABEL_PERAN[d.peran];
  return true;
}
export const rpc = (nama, args = {}) => store.backend.rpc(nama, args);
export async function keluar() { await store.backend.keluar(); store.db = null; store.peran = null; }

// Hak akses tampilan (tabel HAK di lib/logic.js). Batas sebenarnya dijaga RPC di supabase/schema.sql.
const punya = (hak) => () => berhak(store, hak);
export const adalahAdmin = () => store.peran === 'master_admin';
export const bolehWarga = punya('warga');
export const bolehStatusRonda = punya('statusRonda');
export const bolehKeuangan = punya('keuangan');
export const bolehTutupBuku = punya('tutupBuku');
export const bolehRincian = punya('tarif');
export const bolehAbsensi = punya('absensi');
export const bolehAnggota = punya('anggota');
export const bolehPengumuman = punya('pengumuman');
