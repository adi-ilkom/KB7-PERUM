// Backend Supabase. Semua tulis lewat RPC. Baca: get_portal_ringkas (tahun berjalan) dan get_data_tahun (tahun yang
// dipilih). get_portal_data mengirim semua tahun, jadi hanya untuk Backup Excel dan salinan Mode Uji Coba.
import { SUPABASE_URL, SUPABASE_ANON_KEY, DOMAIN_AKUN } from '../config.js?v=20261230-17';
import { muat } from '../lib/cdn.js?v=20261230-17';
import { ringkasPortal, isiTahun } from '../lib/tahun.js?v=20261230-17';
import { hariIniWIB } from '../lib/util.js?v=20261230-17';
import { salinDalam } from '../lib/lawas.js?v=20261230-17';

const KUNCI = 'kb7c_token_warga', BUCKET = 'dokumen-pbb', BUCKET_NOTA = 'nota-kas';
let dikunci = false;   // Mode Uji Coba aktif di halaman ini
/** Batas menunggu jawaban server: singkat untuk menyimpan dan masuk, lebih longgar untuk membaca. */
const BATAS_TULIS = 20000, BATAS_BACA = 45000, BATAS_SEMUA = 90000;
const batas = (url) => /\/storage\/v1\//.test(url) ? BATAS_SEMUA : /\/rpc\/(get_portal_data|ekspor_)/.test(url) ? BATAS_SEMUA : /\/rpc\/get_/.test(url) ? BATAS_BACA : BATAS_TULIS;
/** fetch dengan batas waktu, dipakai semua permintaan Supabase termasuk penyegaran sesi. */
async function ambil(url, opsi = {}) {
  if (dikunci) throw new TypeError('Failed to fetch');   // Mode Uji Coba: penyegaran sesi otomatis pun tidak boleh keluar
  const c = new AbortController(); let habis = false;
  // Pewaktu sengaja tidak dihentikan setelah kepala jawaban tiba, supaya isi yang macet juga terputus.
  setTimeout(() => { habis = true; c.abort(); }, batas(String(url?.url || url)));
  // Warga tidak punya akun Supabase. Tokennya diperiksa policy Storage lewat header ini (public.boleh_baca_pbb, public.boleh_baca_nota).
  const warga = /\/storage\/v1\//.test(String(url?.url || url)) && localStorage.getItem(KUNCI);
  if (warga) { const h = new Headers(opsi.headers); h.set('x-token-warga', warga); opsi = { ...opsi, headers: h }; }
  opsi.signal?.addEventListener('abort', () => c.abort());
  try { return await fetch(url, { ...opsi, signal: c.signal }); } catch (e) { throw habis ? new Error('BATAS_WAKTU') : e; }
}
const PUTUS = /BATAS_WAKTU|aborted|failed to fetch|networkerror|load failed|fetch failed|network request failed/i;
/** Galat server yang ditulis untuk pengguna (raise exception, kode P0001) diteruskan apa adanya; sisanya tidak pernah ditampilkan mentah. */
const KODE = {
  22003: 'Angkanya terlalu besar. Periksa kembali nominalnya.', 22007: 'Tanggal tidak valid. Periksa kembali tanggalnya.', 22008: 'Tanggal tidak valid. Periksa kembali tanggalnya.',
  '22P02': 'Ada isian yang formatnya tidak sesuai. Periksa kembali angka dan tanggalnya.', 23502: 'Masih ada isian wajib yang kosong.', 23503: 'Data ini masih terhubung dengan catatan lain.',
  23505: 'Data sudah pernah dicatat.', 23514: 'Ada isian yang tidak sesuai aturan. Periksa kembali nominal dan pilihannya.', 42501: 'Akun ini tidak berhak melakukan aksi ini.',
  57014: 'Server terlalu lama memproses permintaan ini. Coba lagi sebentar.', 40001: 'Data sedang diubah orang lain. Coba lagi sebentar.', '40P01': 'Data sedang diubah orang lain. Coba lagi sebentar.', '55P03': 'Data sedang diubah orang lain. Coba lagi sebentar.',
};
const terjemah = (e) => {
  const m = e?.message || String(e);
  if (e?.code === 'P0001') return m;
  if (/BATAS_WAKTU|aborted/i.test(m)) return 'Server terlalu lama menjawab. Periksa koneksi internet Anda, lalu coba lagi.';
  if (/invalid login credentials/i.test(m)) return 'Username atau password salah.';
  if (PUTUS.test(m)) return 'Tidak bisa terhubung ke server. Periksa koneksi internet Anda.';
  if (/JWT|refresh token|suitable key|wrong key type/i.test(m)) return 'Sesi berakhir. Silakan masuk kembali.';
  if (/could not find the function/i.test(m)) return 'Database belum diperbarui untuk fitur ini. Jalankan skrip migrasi terbaru di SQL Editor Supabase.';
  if (/duplicate key/i.test(m)) return 'Data sudah pernah dicatat.';
  if (/too many|rate limit/i.test(m)) return 'Terlalu banyak percobaan. Coba lagi beberapa menit.';
  return KODE[e?.code] || 'Server tidak bisa memproses permintaan ini. Coba lagi. Bila terus berulang, hubungi pengurus.';
};
/** Galat Storage tidak punya kode seperti database, jadi dikenali dari pesannya. */
const galatBerkas = (e, umum) => {
  const m = e?.message || '';
  if (/bucket not found/i.test(m)) return 'Penyimpanan belum disiapkan. Jalankan migrasi-dokumen-pbb.sql di SQL Editor Supabase.';
  if (/row-level security|unauthorized/i.test(m)) return KODE[42501];
  if (/maximum allowed size|too large/i.test(m)) return 'Ukuran file PDF maksimal 5 MB.';
  if (/mime type/i.test(m)) return 'File harus berformat PDF (.pdf).';
  return PUTUS.test(m) || /JWT/i.test(m) ? terjemah(e) : umum;
};
export async function buat() {
  await muat('supabase');
  const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { global: { fetch: ambil } });
  let penuh = null;   // penuh: seluruh data dari database yang belum menjalankan migrasi-filter-tahun-saldo-awal.sql
  const panggil = async (nama, args) => {
    if (dikunci) throw new Error('Mode Uji Coba aktif: tidak ada yang dikirim ke Supabase.');
    const tulis = !/^(get_|ambil_|ekspor_|verify_|akhiri_)/.test(nama);
    if (tulis && navigator.onLine === false) throw new Error('Tidak ada koneksi internet. Belum ada yang dikirim. Coba lagi setelah tersambung.');
    let { data, error, status } = await sb.rpc(nama, args);
    // Jam HP yang tertinggal membuat browser mengira sesi pengurus masih berlaku. Permintaan yang ditolak (401) belum dijalankan server, jadi aman diulang.
    if (error && status === 401 && !(await sb.auth.refreshSession()).error) ({ data, error, status } = await sb.rpc(nama, args));
    if (error) throw Object.assign(new Error(terjemah(error)), { status, takAda: error.code === 'PGRST202', takPasti: tulis && (PUTUS.test(error.message || '') || status >= 502) }); return data; };
  const token = () => localStorage.getItem(KUNCI);
  const gudang = (bucket = BUCKET) => { if (dikunci) throw new Error('Mode Uji Coba aktif: tidak ada yang dikirim ke Supabase.'); return sb.storage.from(bucket); };
  return {
    online: true,
    rpc: panggil,
    /** Dipakai Mode Uji Coba: menolak semua panggilan database sampai halaman dimuat ulang. */
    kunci() { dikunci = true; sb.auth.stopAutoRefresh(); },
    token,
    async data() {
      const { data: { session } } = await sb.auth.getSession();
      if (!session && !token()) return { ok: false };
      let d;
      const p = { p_token: session ? null : token() };
      try {
        if (!penuh) try { d = await panggil('get_portal_ringkas', p); } catch (e) { if (!e.takAda) throw e; }
        if (!d) { penuh = await panggil('get_portal_data', p); d = ringkasPortal(penuh, hariIniWIB(penuh.waktu ? new Date(penuh.waktu) : undefined)); }
      } catch (e) {
        // Sesi ditolak server (mis. kunci JWT dirotasi): kembali ke gerbang, jangan buntu di layar galat.
        if (!session || e.status !== 401) throw e;
        d = { ok: false };
      }
      if (!d.ok) { if (session) await sb.auth.signOut({ scope: 'local' }); else localStorage.removeItem(KUNCI); }
      return d;
    },
    /** Isi satu tahun yang dipilih, disaring di server. */
    tahun: async (t) => penuh ? salinDalam(isiTahun(penuh, t)) : panggil('get_data_tahun', { p_tahun: t, p_token: token() }),
    lengkap: () => panggil('get_portal_data', { p_token: token() }),
    audit: (sebelum, batas) => panggil('get_audit_logs', { p_token: token(), p_sebelum: sebelum, p_batas: batas }),
    /** Pita Sapaan Momen untuk Halaman Masuk; satu-satunya bacaan tanpa sesi. */
    sapaan: () => panggil('ambil_sapaan_momen'),
    /** Dokumen PBB: keterangannya lewat RPC, berkasnya di Storage. */
    pbb: {
      baca: () => panggil('get_dokumen_pbb', { p_token: token() }),
      async berkas(path) {
        const { data, error } = await gudang().download(path);
        if (error) throw new Error(galatBerkas(error, 'File PDF tidak ditemukan di penyimpanan. Coba lagi, atau minta pengurus mengunggahnya ulang.'));
        return data;
      },
      async unggah(path, file) {
        const { error } = await gudang().upload(path, file, { contentType: 'application/pdf', upsert: false });
        if (error) throw new Error(galatBerkas(error, 'File PDF gagal diunggah. Coba lagi sebentar.'));
      },
      async buang(daftar) { const { data, error } = await gudang().remove(daftar); if (error || data.length < daftar.length) throw new Error('File lama belum terhapus.'); },
    },
    /** Foto nota pengeluaran, bucket privat nota-kas. Jalurnya dicatat di transaksi.nota_path. */
    nota: {
      async berkas(path) { const { data, error } = await gudang(BUCKET_NOTA).download(path); if (error) throw new Error(PUTUS.test(error.message || '') ? terjemah(error) : 'Foto nota tidak bisa dibuka. Coba lagi sebentar.'); return data; },
      async unggah(path, f) {
        const { error } = await gudang(BUCKET_NOTA).upload(path, f, { contentType: 'image/jpeg', upsert: false });
        if (error) throw new Error(/bucket not found/i.test(error.message) ? 'Penyimpanan foto belum disiapkan. Jalankan migrasi-kas-tunggal.sql di SQL Editor Supabase.' : /row-level security|unauthorized/i.test(error.message) ? KODE[42501] : PUTUS.test(error.message || '') ? terjemah(error) : 'Foto nota gagal diunggah. Coba lagi, atau simpan tanpa foto.');
      },
      async buang(path) { await gudang(BUCKET_NOTA).remove([path]); },
      /** Pembersihan tahun lama. File yang ditolak policy dilewati Storage tanpa galat, jadi sisanya dihitung ulang server lewat bersihkan_foto_nota. */
      async buangBanyak(daftar) { for (let i = 0; i < daftar.length; i += 100) { const { error } = await gudang(BUCKET_NOTA).remove(daftar.slice(i, i + 100)); if (error) throw new Error(PUTUS.test(error.message || '') || /JWT/i.test(error.message || '') ? terjemah(error) : 'Penyimpanan Supabase menolak sebagian penghapusan.'); } },
    },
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
