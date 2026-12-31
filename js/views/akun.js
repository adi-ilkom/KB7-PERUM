// Akun pengurus (khusus Admin): kartu akun, pembuatan akun, serta audit dan ubah izin.
// Daftar wewenang diambil dari HAK (lib/logic.js), sumber yang sama dengan tombol di semua halaman.
import { html, ikon } from '../lib/util.js?v=20261231-12';
import { dialog, formulir, konfirmasi, gambarIkon, toast } from '../lib/ui.js?v=20261231-12';
import { store, hapusRtAktif, kuningSiap } from '../data/store.js?v=20261231-12';
import { kerjakan } from '../lib/app.js?v=20261231-12';
import { IZIN, HAK, berhak } from '../lib/logic.js?v=20261231-12';

/** Izin Kas Ronda baru dikenal database setelah migrasi-kompensasi-ronda.sql, izin Tidak Wajib IPL setelah migrasi-ipl-tidak-wajib.sql. */
const izinAda = () => IZIN.filter(([k]) => (k !== 'kas_ronda' || store.db.kompensasi_siap) && (k !== 'ipl_tidak_wajib' || kuningSiap()));
const SARAN = ['Sekretaris', 'Keamanan', 'Bendahara', 'RT', 'Humas'];
const cari = (b) => store.db.staff.find((a) => a.username === b.dataset.u);
const admin = (a) => a.peran === 'master_admin';
/** Hak hapus warga akun RT juga mengikuti sakelar di bawah daftar akun. */
const dapat = (a, k) => berhak(a, k) && (k !== 'hapusWarga' || admin(a) || hapusRtAktif());
const sakelarSiap = () => store.db.settings.hapus_warga_rt !== undefined;
const lencana = (a) => admin(a) ? html`<span class="cap cap-hijau">${ikon('shield-check', 'w-4 h-4')}Akses Penuh</span>`
  : html`${izinAda().filter(([k]) => a.permissions.includes(k)).map(([, , , p]) => html`<span class="cap cap-navy">${p}</span>`)}${berhak(a, 'tarif') && html`<span class="cap cap-emas">Tarif IPL</span>`}`;

/** Bagian "Akun Pengurus" di halaman Pengaturan. */
export const kartuAkun = (db) => html`<section class="kartu kartu-rapat lg:col-span-2"><div class="flex justify-between items-center gap-3 p-4 border-b border-slate-200"><div><h2>Akun Pengurus</h2><p class="text-sm text-slate-600">Klik akun untuk memeriksa atau mengubah izinnya.</p></div><button class="tombol tombol-garis tombol-kecil flex-none" data-act="akunBaru">${ikon('user-plus')}Buat akun</button></div>
  ${!db.akun_siap && html`<div class="siaga m-4"><b>Database belum diperbarui.</b> Jalankan migrasi-akun-pengurus.sql di SQL Editor Supabase agar akun bisa dibuat dan izinnya bisa diubah.</div>`}
  ${db.akun_siap && !db.kompensasi_siap && html`<div class="siaga m-4"><b>Izin "Kas Ronda & Kompensasi" belum tersedia.</b> Jalankan migrasi-kompensasi-ronda.sql di SQL Editor Supabase. Sampai itu selesai, aturan kompensasi lama tetap dipakai.</div>`}
  ${db.akun_siap && !kuningSiap() && html`<div class="siaga m-4"><b>Izin "Kelola Tidak Wajib IPL" belum tersedia.</b> Jalankan migrasi-ipl-tidak-wajib.sql di SQL Editor Supabase. Sampai itu selesai, aturan IPL lama tetap dipakai.</div>`}
  <div class="daftar">${db.staff.map((a) => html`<div class="kartu-akun"><button type="button" class="akun-info" data-act="akunDetail" data-u="${a.username}" aria-label="Detail akun ${a.username}"><span class="akun-nama">${a.username}${!a.aktif && html` <span class="cap cap-merah">Nonaktif</span>`}</span><span class="block text-sm text-slate-600">${admin(a) ? 'Master Admin' : a.jabatan}${a.nama && `, ${a.nama}`}</span><span class="flex flex-wrap gap-1.5 mt-1.5">${lencana(a)}</span></button>
    <div class="akun-aksi"><button class="tombol tombol-garis tombol-kecil" data-act="akunDetail" data-u="${a.username}">${ikon('list-checks')}Detail / Izin</button><button class="tombol tombol-garis tombol-kecil" data-act="akunReset" data-u="${a.username}">${ikon('key-round')}Reset password</button>${!admin(a) && html`<button class="tombol tombol-garis tombol-kecil" data-act="akunStatus" data-u="${a.username}">${a.aktif ? 'Nonaktifkan' : 'Aktifkan'}</button>`}</div></div>`)}</div>
  <div class="p-4 border-t border-slate-200"><label class="kolom cek"><input type="checkbox" class="sakelar" role="switch" id="hapus-warga-rt" data-ubah="hapusWargaRt" ${hapusRtAktif() && html`checked`} ${!sakelarSiap() && html`disabled`}><span>Izinkan Pak RT menghapus data warga<small class="bantuan block !mt-0 font-medium">${sakelarSiap() ? 'Berlaku untuk akun bertipe RT yang memegang izin Data Warga. Langsung tersimpan.' : 'Belum tersedia. Jalankan migrasi-ipl-rata-status-hunian.sql di SQL Editor Supabase.'}</small></span></label></div></section>`;

const wewenang = (a) => {
  const semua = Object.entries(HAK).filter(([k]) => (k !== 'kasRonda' || store.db.kompensasi_siap) && (k !== 'tidakWajibIpl' || kuningSiap())), bisa = semua.filter(([k]) => dapat(a, k)), kunci = semua.filter(([k]) => !dapat(a, k));
  const baris = (d, ik, ket) => d.length ? html`<ul>${d.map(([, h]) => html`<li>${ikon(ik, 'w-5 h-5')}<span><b>${h.label}</b>${ket(h) && html`<small>${ket(h)}</small>`}</span></li>`)}</ul>` : html`<p class="bantuan">Tidak ada.</p>`;
  return html`<section class="wewenang bisa"><h3>Dapat dilakukan</h3>${baris(bisa, 'circle-check', (h) => h.ket)}</section><section class="wewenang kunci"><h3>Dibatasi / Tidak dapat dilakukan</h3>${baris(kunci, 'lock', (h) => h.kunci || 'Izinnya tidak dicentang')}</section>`;
};
const isianJabatan = { nama: 'jabatan', label: 'Jabatan', wajib: 1, lebar: 1, contoh: 'mis. Sekretaris' };
const saranJabatan = (nilai) => ({ tipe: 'info', isi: html`<div class="saran" role="group" aria-label="Saran jabatan">${SARAN.map((s) => html`<button type="button" data-saran="${s}" aria-pressed="${String(s === nilai)}">${s}</button>`)}</div><p class="bantuan">Pilih saran atau ketik jabatan lain. Jabatan hanya nama; wewenangnya ditentukan centang izin di bawah.</p>` });
const pilihanIzin = (izin) => ({ tipe: 'info', isi: html`<div role="group" aria-label="Izin akun"><p class="judul-kolom">Izin <span class="text-red-700" aria-hidden="true">*</span> <span class="font-medium text-slate-600">(minimal 1)</span></p><div class="pil-kategori">${izinAda().map(([k, l, ket]) => html`<label><input type="checkbox" name="izin" value="${k}" ${izin.includes(k) && html`checked`}><span><b>${l}</b><small>${ket}</small></span></label>`)}</div></div>` });
const izinDari = (form) => [...form.querySelectorAll('[name=izin]:checked')].map((e) => e.value);
const tandaiSaran = (form) => { for (const b of form.querySelectorAll('[data-saran]')) b.setAttribute('aria-pressed', String(b.dataset.saran === form.elements.jabatan.value.trim())); };
/** Formulir akun: tombol saran jabatan dan minimal satu izin. */
function formAkun(opsi, saatUbah) {
  const ubah = (form) => { tandaiSaran(form); saatUbah?.(form); };
  const d = formulir({ ...opsi, saatInput: (e) => ubah(e.target.form), simpan: (n) => {
    const izin = izinDari(d); if (!izin.length) throw new Error('Pilih minimal satu izin.'); return opsi.simpan(n, izin); } });
  const form = d.querySelector('form');
  form.addEventListener('click', (e) => { const b = e.target.closest('[data-saran]'); if (b) { form.elements.jabatan.value = b.dataset.saran; ubah(form); } });
  return d;
}
const buatAkun = () => formAkun({ judul: 'Buat akun pengurus', tombol: 'Buat akun',
  fields: [{ nama: 'username', label: 'Username', wajib: 1, contoh: 'mis. sekretaris', bantuan: 'Huruf kecil dan angka, tanpa spasi.' }, { nama: 'nama', label: 'Nama' }, isianJabatan, saranJabatan(''), pilihanIzin([]),
    { nama: 'password', label: 'Password baru', tipe: 'password', wajib: 1, lebar: 1, bantuan: 'Minimal 8 karakter. Sampaikan langsung ke orangnya.' }],
  simpan: (n, izin) => kerjakan('admin_buat_staff', { p_username: n.username, p_nama: n.nama, p_jabatan: n.jabatan, p_permissions: izin, p_password: n.password }, 'Akun dibuat.') });

function detail(a) {
  if (admin(a)) return dialog({ judul: `Akun ${a.username}`, lebar: 'dialog-kecil', isi: html`<div class="akses-penuh">${ikon('shield-check', 'w-8 h-8')}<p><b>Akses Penuh — Master Admin (Akun Utama)</b></p><p class="text-[15px]">Akun ini bisa melakukan semua hal di portal. Izinnya tidak bisa diturunkan dan akunnya tidak bisa dinonaktifkan.</p></div>`, kaki: html`<button type="button" class="tombol tombol-utama" data-tutup>Tutup</button>` });
  const d = formAkun({ judul: `Akun ${a.username}`, tombol: 'Simpan Perubahan', nilai: a,
    pengantar: html`<p class="mb-3"><b class="text-navy">${a.jabatan}</b>${a.nama && `, ${a.nama}`}${!a.aktif && html` <span class="cap cap-merah">Nonaktif, tidak bisa masuk</span>`}</p><div id="audit-izin" class="audit-izin" aria-live="polite">${wewenang(a)}</div><h3 class="judul-ubah">Ubah jabatan dan izin</h3>`,
    fields: [isianJabatan, saranJabatan(a.jabatan), { nama: 'nama', label: 'Nama', lebar: 1 }, pilihanIzin(a.permissions)],
    simpan: (n, izin) => kerjakan('admin_ubah_staff', { p_username: a.username, p_nama: n.nama, p_jabatan: n.jabatan, p_permissions: izin }, 'Izin akun diperbarui.') },
  (form) => { const el = d.querySelector('#audit-izin'); el.innerHTML = wewenang({ ...a, permissions: izinDari(form) }); gambarIkon(el); });
  return d;
}
export const ubahAkun = {
  async hapusWargaRt(_, el) {
    const aktif = el.checked; el.disabled = true;
    try { await kerjakan('atur_hapus_warga_rt', { p_aktif: aktif }, aktif ? 'Pak RT sekarang bisa menghapus data warga.' : 'Pak RT tidak bisa lagi menghapus data warga.'); }
    catch (e) { el.checked = !aktif; toast(e.message, 'galat'); } finally { el.disabled = false; }
  },
};
export const aksiAkun = {
  akunBaru: () => { buatAkun(); }, akunDetail: (b) => { detail(cari(b)); },
  akunReset(b) { const a = cari(b); formulir({ judul: `Reset password ${a.username}`, tombol: 'Simpan password baru', fields: [{ nama: 'password', label: 'Password baru', tipe: 'password', wajib: 1, lebar: 1, bantuan: 'Minimal 8 karakter. Sampaikan langsung ke orangnya.' }], simpan: (n) => kerjakan('admin_reset_staff', { p_username: a.username, p_password: n.password }, 'Password diganti.') }); },
  async akunStatus(b) { const a = cari(b); if (await konfirmasi(`${a.aktif ? 'Nonaktifkan' : 'Aktifkan'} akun ${a.username}?`, a.aktif ? 'Akun ini langsung kehilangan akses ke portal.' : 'Akun ini bisa masuk lagi dengan password terakhirnya.', { ya: a.aktif ? 'Nonaktifkan' : 'Aktifkan', bahaya: a.aktif })) await kerjakan('admin_status_staff', { p_username: a.username, p_aktif: !a.aktif }, 'Status akun diperbarui.'); },
};
