// Mode Uji Coba (khusus Master Admin). Data disalin ke memori dan dijalankan oleh mesin lokal data/demo.js.
// Salinannya memuat semua tahun sekaligus, jadi pindah tahun dan saldo pindahan dihitung di memori.
// Koneksi Supabase dikunci selama mode ini. Status dan data percobaan disimpan di sessionStorage tab ini saja:
// bertahan saat halaman dimuat ulang, hilang saat tab ditutup atau tombol "Keluar & Reset Uji Coba" ditekan.
import { html, ikon, hariIniWIB, aturSelisih, selisihJam, tglHari, HARI, hariKe, dua } from '../lib/util.js?v=20261227-33';
import { toast } from '../lib/ui.js?v=20261227-33';
import { ONLINE, store, hariIni, muatData, adalahAdmin } from '../data/store.js?v=20261227-33';
import { app } from '../lib/app.js?v=20261227-33';
import { malamTerdekat } from '../lib/logic.js?v=20261227-33';
import { salinDalam, akhirDari } from '../lib/lawas.js?v=20261227-33';

const uji = { sudut: 'admin', jam: 'asli', buka: true, admin: null, selisih: 0, minggu: '', batas: 9 };
// Status dan data dipisah supaya ganti sudut pandang atau jam tidak menulis ulang seluruh data.
const KUNCI = 'kb7c_uji', KUNCI_DATA = 'kb7c_uji_data';
export const adaUji = () => { try { return !!sessionStorage.getItem(KUNCI); } catch { return false; } };
let sudahIngatkan = false;
function tulis(kunci, isi) {
  try { sessionStorage.setItem(kunci, isi); return true; } catch {
    if (!sudahIngatkan) toast('Penyimpanan browser penuh atau diblokir. Perubahan uji coba berikutnya tidak bertahan bila halaman dimuat ulang.', 'galat');
    sudahIngatkan = true; return false;
  }
}
const simpanStatus = () => tulis(KUNCI, JSON.stringify({ sudut: uji.sudut, jam: uji.jam, admin: uji.admin, selisih: uji.selisih, minggu: uji.minggu }));
// peta & buku hanya hitungan sementara. Password dan PIN yang dicoba tidak pernah ditulis ke penyimpanan browser.
const simpanData = (db) => tulis(KUNCI_DATA, JSON.stringify(db, (k, x) => ['peta', 'buku', 'password', 'pin'].includes(k) ? undefined : x));
const sesiUji = () => uji.sudut === 'warga' ? { peran: 'warga', nama: '' } : uji.admin;
/** Jam yang disimulasikan. '09:30' berarti 30 menit setelah batas absensi menurut Pengaturan Ronda. */
const pukul = (k = uji.jam) => k === '09:30' ? `${dua(uji.batas)}:30` : k;
const pasangJam = () => aturSelisih(uji.jam === 'asli' ? uji.selisih : Date.parse(`${uji.minggu}T${pukul()}:00+07:00`) - Date.now());
/** Mesin lokal di atas salinan data. asli hanya dipakai untuk tanggal (Mode Preview punya tanggal simulasi sendiri). */
const mesin = async (db, asli) => (await import('../data/demo.js?v=20261227-33')).buat({ db, sesi: sesiUji(), simpan: simpanData, hariIni: () => uji.jam === 'asli' ? asli.hariIni?.() ?? hariIniWIB() : hariIniWIB() });

/** Dipanggil main.js sebelum backend asli dibuat, jadi klien Supabase tidak pernah dimuat selama uji coba berlanjut. */
export async function pulihkanUji() {
  const s = JSON.parse(sessionStorage.getItem(KUNCI)), db = JSON.parse(sessionStorage.getItem(KUNCI_DATA));
  if (!s?.admin || !db?.settings) throw new Error('Data uji coba di tab ini rusak.');
  Object.assign(uji, { sudut: s.sudut, jam: s.jam, admin: s.admin, selisih: s.selisih, minggu: s.minggu, buka: innerWidth >= 900, batas: db.ronda?.ronda_batas_absen ?? 9 });
  store.uji = true; pasangJam();
  store.backend = await mesin({ ...db, pin: '' }, ONLINE ? {} : await (await import('../data/demo.js?v=20261227-33')).buat());
}
/** Menghapus semua percobaan, lalu memuat ulang ke portal asli. Sesi pengurus yang sedang masuk tidak disentuh. */
export function keluarUji() {
  try { for (const k of [KUNCI, KUNCI_DATA, 'kb7c_uji_warna']) sessionStorage.removeItem(k); } catch { /* penyimpanan diblokir: tidak ada yang tersimpan */ }
  location.reload();
}

const SUDUT = [['admin', 'Sebagai Master Admin'], ['warga', 'Simulasi Warga (Tanpa Login)']];
const JAM = () => { const h = HARI[hariKe(uji.minggu)]; return [['asli', 'Waktu Asli'], ['01:00', `Simulasi Terbuka (${h} 01.00 WIB)`], ['09:30', `Simulasi Terkunci (${h} ${pukul('09:30').replace(':', '.')} WIB)`]]; };

async function mulaiUji() {
  if (store.uji || !adalahAdmin()) return;
  if (window.PORTAL?.belumSimpan?.()) throw new Error('Simpan atau batalkan dulu perubahan yang belum tersimpan.');
  const asli = store.backend, [d, audit] = await Promise.all([asli.lengkap(), asli.audit(null, 100)]);
  if (!d?.ok || d.peran !== 'master_admin') throw new Error('Mode Uji Coba hanya untuk Master Admin.');
  const { ok, peran, nama, jabatan, izin, waktu, pin_bawaan, ...isi } = salinDalam(d), hariAsli = asli.hariIni?.() ?? hariIniWIB();
  uji.admin = { peran, nama, username: isi.staff.find((a) => a.peran === peran)?.username }; uji.selisih = selisihJam(); 
  uji.minggu = malamTerdekat(store.db, hariAsli); uji.batas = store.db.ronda.ronda_batas_absen;
  const db = { ...isi, audit: audit.reverse(), pin: '', noKuitansi: Math.max(0, ...isi.ipl.map((i) => +akhirDari(i.no_kuitansi.split('-')) || 0)) };
  if (!db.struktur?.length) delete db.struktur;   // masih kosong: mesin lokal mengisinya dengan contoh
  uji.sudut = 'admin'; uji.jam = 'asli';
  const backend = await mesin(db, asli);
  asli.kunci?.(); store.uji = true; store.backend = backend; uji.buka = innerWidth >= 900;
  // Data dulu, baru status: status hanya ada bila datanya juga ada.
  if (simpanData(db)) simpanStatus();
  await muatData(); document.querySelector('dialog[open]')?.close(); app.gambar(); toast('Mode Uji Coba aktif. Data asli tidak akan berubah.');
}
const catatStatus = () => { if (adaUji()) simpanStatus(); };
async function sudut(b) { uji.sudut = b.dataset.k; store.backend.sudut(sesiUji()); catatStatus(); await muatData(); app.gambar(); }
/** Malam yang disimulasikan mengikuti jadwal dan jam yang sedang dicoba. */
function malamUji() { uji.jam = 'asli'; pasangJam(); uji.minggu = malamTerdekat(store.db, hariIni()); uji.batas = store.db.ronda.ronda_batas_absen; }
async function jam(b) { malamUji(); uji.jam = b.dataset.k; pasangJam(); catatStatus(); tutupDiHp(); await muatData(); app.gambar(); }
/** Di HP panel menutupi separuh layar, jadi ditutup sendiri setelah jam dipilih atau halaman berpindah. */
function tutupDiHp() { if (innerWidth < 900) uji.buka = false; }
addEventListener('hashchange', tutupDiHp);
const ringkas = () => `${uji.sudut === 'warga' ? 'Warga' : 'Admin'}, ${uji.jam === 'asli' ? 'waktu asli' : pukul().replace(':', '.')}`;
const pilihan = (label, act, daftar, aktif) => html`<div role="group" aria-label="${label}"><p>${label}</p><div class="uji-pilih">${daftar.map(([k, l]) => html`<button type="button" data-act="${act}" data-k="${k}" aria-pressed="${String(k === aktif)}">${l}</button>`)}</div></div>`;
export const pitaUji = () => store.uji && html`<div class="pita-uji" role="region" aria-label="Mode Uji Coba"><div class="uji-atas"><p>${ikon('flask-conical', 'w-5 h-5')}<span><b><span class="uji-lebar">MODE </span>UJI COBA<span class="uji-lebar"> AKTIF</span></b><span class="uji-lebar"> — Data simulasi lokal, tidak masuk Supabase &amp; tidak dilihat warga</span></span></p>
  <div class="uji-tombol"><button type="button" data-act="ujiPanel" aria-expanded="${String(uji.buka)}">${ikon(uji.buka ? 'chevron-up' : 'sliders-horizontal', 'w-4 h-4')}${uji.buka ? 'Kontrol' : html`<span class="uji-lebar">Kontrol: </span>${ringkas()}`}</button><button type="button" class="uji-keluar" data-act="ujiKeluar" aria-label="Keluar &amp; Reset Uji Coba">${ikon('log-out', 'w-4 h-4')}Keluar<span class="uji-lebar"> &amp; Reset Uji Coba</span></button></div></div>
  ${uji.buka && html`<div class="uji-panel">${pilihan('Sudut pandang', 'ujiSudut', SUDUT, uji.sudut)}${pilihan('Jam absensi ronda', 'ujiJam', JAM(), uji.jam)}<p class="uji-info">Tanggal portal: ${tglHari(hariIni())}. Jadwal ronda yang diuji: ${tglHari(uji.minggu)}.</p></div>`}</div>`;
export const tombolUji = () => adalahAdmin() && !store.uji && html`<button type="button" data-act="ujiMulai">${ikon('flask-conical')}<span>Mode Uji Coba</span></button>`;
export const kartuUji = () => html`<section class="kartu lg:col-span-2"><h2>Mode Uji Coba</h2><p class="text-[15px] text-slate-600 mt-1">Coba semua fitur portal dengan salinan data, termasuk absensi sebagai warga pada jam yang disimulasikan. Tidak ada yang tersimpan ke Supabase. Data percobaan tetap ada saat halaman dimuat ulang, dan hilang saat Anda keluar dari mode ini atau menutup tab.</p>${store.uji ? html`<p class="catatan mt-3">Sedang aktif. Gunakan pita di bagian atas layar untuk mengatur simulasi atau keluar.</p>` : html`<button class="tombol tombol-garis mt-3" data-act="ujiMulai">${ikon('flask-conical')}Aktifkan Mode Uji Coba</button>`}</section>`;
export const aksiUji = { ujiMulai: mulaiUji, ujiPanel() { uji.buka = !uji.buka; app.gambar(); }, ujiSudut: sudut, ujiJam: jam, ujiKeluar: keluarUji };
