// Backend Supabase. Semua baca lewat get_portal_data, semua tulis lewat RPC.
import { SUPABASE_URL, SUPABASE_ANON_KEY, DOMAIN_AKUN } from '../config.js?v=20261225-10';
import { muat } from '../lib/cdn.js?v=20261225-10';

const KUNCI = 'kb7c_token_warga';
const terjemah = (e) => {
  const m = e?.message || String(e);
  if (/invalid login credentials/i.test(m)) return 'Username atau password salah.';
  if (/failed to fetch|networkerror|load failed/i.test(m)) return 'Tidak bisa terhubung ke server. Periksa koneksi internet Anda.';
  if (/JWT|refresh token|suitable key|wrong key type/i.test(m)) return 'Sesi berakhir. Silakan masuk kembali.';
  if (/could not find the function/i.test(m)) return 'Database belum diperbarui untuk fitur ini. Jalankan skrip migrasi terbaru di SQL Editor Supabase.';
  if (/duplicate key/i.test(m)) return 'Data sudah pernah dicatat.';
  if (/too many|rate limit/i.test(m)) return 'Terlalu banyak percobaan. Coba lagi beberapa menit.';
  return m;
};
export async function buat() {
  await muat('supabase');
  const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  let dikunci = false;
  const panggil = async (nama, args) => {
    if (dikunci) throw new Error('Mode Uji Coba aktif: tidak ada yang dikirim ke Supabase.');
    const { data, error, status } = await sb.rpc(nama, args); if (error) throw Object.assign(new Error(terjemah(error)), { status }); return data; };
  const token = () => localStorage.getItem(KUNCI);
  return {
    online: true,
    rpc: panggil,
    /** Dipakai Mode Uji Coba: menolak semua panggilan database sampai halaman dimuat ulang. */
    kunci() { dikunci = true; },
    token,
    async data() {
      const { data: { session } } = await sb.auth.getSession();
      if (!session && !token()) return { ok: false };
      let d;
      try { d = await panggil('get_portal_data', { p_token: session ? null : token() }); } catch (e) {
        // Sesi ditolak server (mis. kunci JWT dirotasi): kembali ke gerbang, jangan buntu di layar galat.
        if (!session || e.status !== 401) throw e;
        d = { ok: false };
      }
      if (!d.ok) { if (session) await sb.auth.signOut({ scope: 'local' }); else localStorage.removeItem(KUNCI); }
      return d;
    },
    audit: (sebelum, batas) => panggil('get_audit_logs', { p_token: token(), p_sebelum: sebelum, p_batas: batas }),
    async masukPin(pin) {
      // PIN bawaan tertulis di repositori publik, jadi tidak boleh membuka data asli.
      if (pin === '123456') throw new Error('PIN bawaan tidak berlaku. Tanyakan PIN terbaru kepada pengurus.');
      const r = await panggil('verify_warga_pin', { p_pin: pin });
      if (!r.ok) throw new Error(r.pesan);
      await sb.auth.signOut({ scope: 'local' }); localStorage.setItem(KUNCI, r.token);
    },
    async masukStaff(user, password) {
      const nama = user.trim().toLowerCase(), email = nama.includes('@') ? nama : `${nama}@${DOMAIN_AKUN}`;
      const { error } = await sb.auth.signInWithPassword({ email, password });
      if (error) throw new Error(terjemah(error));
      localStorage.removeItem(KUNCI);
    },
    async keluar() {
      if (token()) { const t = token(); localStorage.removeItem(KUNCI); await panggil('akhiri_sesi_warga', { p_token: t }).catch(() => {}); }
      await sb.auth.signOut({ scope: 'local' });
    },
  };
}
