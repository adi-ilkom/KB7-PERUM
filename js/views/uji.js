// Mode Uji Coba (khusus Master Admin). Data disalin ke memori dan dijalankan oleh mesin lokal data/demo.js.
// Salinannya memuat semua tahun sekaligus, jadi pindah tahun dan saldo pindahan dihitung di memori.
// Koneksi Supabase dikunci selama mode ini, dan tidak ada yang ditulis ke penyimpanan browser,
// jadi memuat ulang halaman selalu mengembalikan data asli.
import { html, ikon, hariIniWIB, aturSelisih, selisihJam, tglHari } from '../lib/util.js?v=20261225-29';
import { toast } from '../lib/ui.js?v=20261225-29';
import { store, hariIni, muatData, adalahAdmin } from '../data/store.js?v=20261225-29';
import { app } from '../lib/app.js?v=20261225-29';
import { mingguTerdekat } from '../lib/logic.js?v=20261225-29';

const uji = { sudut: 'admin', jam: 'asli', buka: true, admin: null, selisih: 0, minggu: '' };
const SUDUT = [['admin', 'Sebagai Master Admin'], ['warga', 'Simulasi Warga (Tanpa Login)']];
const JAM = [['asli', 'Waktu Asli'], ['01:00', 'Simulasi Terbuka (Minggu 01.00 WIB)'], ['09:30', 'Simulasi Terkunci (Minggu 09.30 WIB)']];

async function mulaiUji() {
  if (store.uji || !adalahAdmin()) return;
  if (window.PORTAL?.belumSimpan?.()) throw new Error('Simpan atau batalkan dulu perubahan yang belum tersimpan.');
  const asli = store.backend, [d, audit] = await Promise.all([asli.lengkap(), asli.audit(null, 100)]);
  if (!d?.ok || d.peran !== 'master_admin') throw new Error('Mode Uji Coba hanya untuk Master Admin.');
  const { ok, peran, nama, jabatan, izin, waktu, pin_bawaan, ...isi } = structuredClone(d), hariAsli = asli.hariIni?.() ?? hariIniWIB();
  uji.admin = { peran, nama, username: isi.staff.find((a) => a.peran === peran)?.username }; uji.selisih = selisihJam(); uji.minggu = mingguTerdekat(hariAsli);
  const db = { ...isi, audit: audit.reverse(), pin: '', noKuitansi: Math.max(0, ...isi.ipl.map((i) => +i.no_kuitansi.split('-').at(-1) || 0)) };
  const backend = await (await import('../data/demo.js?v=20261225-29')).buat({ db, sesi: uji.admin, hariIni: () => uji.jam === 'asli' ? asli.hariIni?.() ?? hariIniWIB() : hariIniWIB() });
  asli.kunci?.(); store.uji = true; store.backend = backend; uji.sudut = 'admin'; uji.jam = 'asli'; uji.buka = innerWidth >= 900;
  await muatData(); document.querySelector('dialog[open]')?.close(); app.gambar(); toast('Mode Uji Coba aktif. Data asli tidak akan berubah.');
}
async function sudut(b) { uji.sudut = b.dataset.k; store.backend.sudut(uji.sudut === 'warga' ? { peran: 'warga', nama: '' } : uji.admin); await muatData(); app.gambar(); }
async function jam(b) {
  uji.jam = b.dataset.k;
  aturSelisih(uji.jam === 'asli' ? uji.selisih : Date.parse(`${uji.minggu}T${uji.jam}:00+07:00`) - Date.now()); tutupDiHp(); await muatData(); app.gambar();
}
/** Di HP panel menutupi separuh layar, jadi ditutup sendiri setelah jam dipilih atau halaman berpindah. */
function tutupDiHp() { if (innerWidth < 900) uji.buka = false; }
addEventListener('hashchange', tutupDiHp);
const ringkas = () => `${uji.sudut === 'warga' ? 'Warga' : 'Admin'}, ${uji.jam === 'asli' ? 'waktu asli' : uji.jam.replace(':', '.')}`;
const pilihan = (label, act, daftar, aktif) => html`<div role="group" aria-label="${label}"><p>${label}</p><div class="uji-pilih">${daftar.map(([k, l]) => html`<button type="button" data-act="${act}" data-k="${k}" aria-pressed="${String(k === aktif)}">${l}</button>`)}</div></div>`;
export const pitaUji = () => store.uji && html`<div class="pita-uji" role="region" aria-label="Mode Uji Coba"><div class="uji-atas"><p>${ikon('flask-conical', 'w-5 h-5')}<span><b><span class="uji-lebar">MODE </span>UJI COBA<span class="uji-lebar"> AKTIF</span></b><span class="uji-lebar"> — Data simulasi lokal, tidak masuk Supabase &amp; tidak dilihat warga</span></span></p>
  <div class="uji-tombol"><button type="button" data-act="ujiPanel" aria-expanded="${String(uji.buka)}">${ikon(uji.buka ? 'chevron-up' : 'sliders-horizontal', 'w-4 h-4')}${uji.buka ? 'Kontrol' : html`<span class="uji-lebar">Kontrol: </span>${ringkas()}`}</button><button type="button" class="uji-keluar" data-act="ujiKeluar" aria-label="Keluar &amp; Reset Uji Coba">${ikon('log-out', 'w-4 h-4')}Keluar<span class="uji-lebar"> &amp; Reset Uji Coba</span></button></div></div>
  ${uji.buka && html`<div class="uji-panel">${pilihan('Sudut pandang', 'ujiSudut', SUDUT, uji.sudut)}${pilihan('Jam absensi ronda', 'ujiJam', JAM, uji.jam)}<p class="uji-info">Tanggal portal: ${tglHari(hariIni())}. Jadwal ronda yang diuji: ${tglHari(uji.minggu)}.</p></div>`}</div>`;
export const tombolUji = () => adalahAdmin() && !store.uji && html`<button type="button" data-act="ujiMulai">${ikon('flask-conical')}<span>Mode Uji Coba</span></button>`;
export const kartuUji = () => html`<section class="kartu lg:col-span-2"><h2>Mode Uji Coba</h2><p class="text-[15px] text-slate-600 mt-1">Coba semua fitur portal dengan salinan data, termasuk absensi sebagai warga pada jam yang disimulasikan. Tidak ada yang tersimpan ke Supabase. Data percobaan hilang saat Anda keluar atau memuat ulang halaman.</p>${store.uji ? html`<p class="catatan mt-3">Sedang aktif. Gunakan pita di bagian atas layar untuk mengatur simulasi atau keluar.</p>` : html`<button class="tombol tombol-garis mt-3" data-act="ujiMulai">${ikon('flask-conical')}Aktifkan Mode Uji Coba</button>`}</section>`;
export const aksiUji = { ujiMulai: mulaiUji, ujiPanel() { uji.buka = !uji.buka; app.gambar(); }, ujiSudut: sudut, ujiJam: jam, ujiKeluar: () => location.reload() };
