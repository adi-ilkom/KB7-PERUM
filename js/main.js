import { html, ikon, tgl } from './lib/util.js?v=20261231-10';
import { gambarIkon, dialog, sibuk, toast, kosong } from './lib/ui.js?v=20261231-10';
import { tambal } from './lib/tambal.js?v=20261231-10';
import { app, tahunBergeser, ulangTahun } from './lib/app.js?v=20261231-10';
import { jam, jalankanJam } from './lib/jam.js?v=20261231-10';
import { tombolTema, gantiTema, warnaStatus, sinkronWarna } from './lib/tema.js?v=20261231-10';
import { sinkronSapaan, isiSapaan, segarkanSapaan, tungguSapaan } from './lib/sapaan.js?v=20261231-10';
import { siapkanPwa, tombolPasang, pasangAplikasi } from './lib/pwa.js?v=20261231-10';
import { kunciGulir, lepasGulir } from './lib/kunci-gulir.js?v=20261231-10';
import { kredit, tautanTentang, bukaTentang, kopCetak, kakiCetak } from './lib/kredit.js?v=20261231-10';
import { store, ONLINE, mulaiStore, muatData, sinkronJam, keluar, hariIni, adalahAdmin, bolehAturRonda, bolehCatatan } from './data/store.js?v=20261231-10';
import { pitaUji, tombolUji, aksiUji, adaUji, pulihkanUji } from './views/uji.js?v=20261231-10';
import gerbang from './views/gerbang.js?v=20261231-10';
import beranda from './views/beranda.js?v=20261231-10';
import keuangan from './views/keuangan.js?v=20261231-10';
import ipl from './views/ipl.js?v=20261231-10';
import warga from './views/warga.js?v=20261231-10';
import ronda from './views/ronda.js?v=20261231-10';
import peta from './views/peta.js?v=20261231-10';
import pbb from './views/pbb.js?v=20261231-10';
import struktur from './views/struktur.js?v=20261231-10';
import kegiatan from './views/kegiatan.js?v=20261231-10';
import dokumentasi from './views/dokumentasi.js?v=20261231-10';
import pembayaran from './views/pembayaran.js?v=20261231-10';
import catatanPengurus from './views/catatan-pengurus.js?v=20261231-10';
import riwayat from './views/riwayat.js?v=20261231-10';
import pengaturan from './views/pengaturan.js?v=20261231-10';
import { lepasRonda } from './views/pengaturan-ronda.js?v=20261231-10';
import { jumlahTitip } from './lib/waktu-ronda.js?v=20261231-10';
import { lepasSapaan } from './views/sapaan-momen.js?v=20261231-10';
import { gantiAnak } from './lib/lawas.js?v=20261231-10';

const RUTE = { beranda, ipl, keuangan, ronda, warga, peta, pbb, struktur, kegiatan, dokumentasi, pembayaran, 'catatan-pengurus': catatanPengurus, riwayat, pengaturan };
const MENU = [['beranda', 'Beranda', 'house'], ['ipl', 'IPL Warga', 'calendar-check'], ['keuangan', 'Keuangan', 'wallet'], ['ronda', 'Ronda', 'shield'], ['warga', 'Data Warga', 'users'], ['peta', 'Peta', 'map'], ['pbb', 'Data PBB', 'receipt-text'], ['struktur', 'Struktur Pengurus', 'network'], ['kegiatan', 'Kegiatan', 'megaphone'], ['dokumentasi', 'Dokumentasi', 'camera'], ['pembayaran', 'Info Pembayaran', 'credit-card'], ['catatan-pengurus', 'Catatan Pengurus', 'notebook-pen', '(Hanya dapat dilihat oleh pengurus)'], ['riwayat', 'Riwayat Perubahan', 'history'], ['pengaturan', 'Pengaturan', 'settings']];
const BAWAH = MENU.filter(([r]) => ['beranda', 'ipl', 'keuangan', 'ronda', 'peta'].includes(r));   // isi navigasi bawah di HP; tidak diulang di laci Menu
const akar = document.getElementById('app');
const boleh = (r) => r === 'catatan-pengurus' ? bolehCatatan() : r !== 'pengaturan' || adalahAdmin() || bolehAturRonda();   // RT hanya melihat bagian Pengaturan Ronda
const jalur = () => { let [r, sub] = location.hash.replace(/^#\/?/, '').split('/'); if (r === 'kegiatan' && sub === 'video') r = 'dokumentasi'; /* tautan lama */ return { r: RUTE[r] && boleh(r) ? r : 'beranda', sub }; };
let tampil = gerbang;

const menu = (aktif, daftar = MENU) => {
  const titip = jumlahTitip();
  return html`<nav class="menu" aria-label="Menu utama">${daftar.filter(([r]) => boleh(r)).map(([r, l, i, ket]) => html`<a href="#/${r}" ${ket && html`class="menu-khusus"`} ${r === aktif && html`aria-current="page"`}>${ikon(i)}<span>${l}${ket && html`<small>${ket}</small>`}</span>${r === 'ronda' && titip ? html`<span class="hitungan" title="Setoran menunggu konfirmasi">${titip}</span>` : ''}</a>`)}</nav>
  <div class="menu mt-auto pt-4">${tombolPasang()}${tombolUji()}<p class="menu-ket">Masuk sebagai<br><b class="text-navy">${store.jabatan}</b></p><button type="button" data-act="keluar">${ikon('log-out')}<span>${store.uji ? 'Keluar & Reset Uji Coba' : 'Keluar'}</span></button></div>`;
};
const pita = () => !ONLINE && html`<div class="pita">Mode Preview Lokal (Hubungkan Supabase untuk sinkronisasi online). Data contoh, tanggal simulasi ${tgl(hariIni())}.</div>`;

/** Tinggi kepala berubah bila pita Mode Uji Coba tampil; menu samping menyesuaikan lewat --atas. */
const ukurKepala = () => { const h = store.uji && akar.querySelector('.atas')?.offsetHeight; h ? document.documentElement.style.setProperty('--atas', h + 'px') : document.documentElement.style.removeProperty('--atas'); };
addEventListener('resize', ukurKepala);
/** Pita sapaan Beranda menempel tepat di bawah kepala. Tingginya diamati, karena bisa berubah saat huruf selesai dimuat atau layar diputar. */
const ukurLekat = () => {
  const l = akar.querySelector('.sapaan-lekat'), gaya = document.documentElement.style;
  for (const [n, e] of [['--kepala', l && akar.querySelector('.atas')], ['--lekat', l]]) e ? gaya.setProperty(n, e.getBoundingClientRect().height + 'px') : gaya.removeProperty(n);
};
const pengamat = window.ResizeObserver && new ResizeObserver(ukurLekat);
function amatiLekat() { ukurLekat(); pengamat?.disconnect(); if (akar.querySelector('.sapaan-lekat')) for (const e of akar.querySelectorAll('.atas,.sapaan-lekat')) pengamat?.observe(e); }

/** Halaman masuk dikunci pas satu layar; begitu masuk portal kuncinya langsung dilepas. */
function kunciLayar(kunci) {
  if (document.body.classList.contains('login-locked') === kunci) return;
  for (const e of [document.documentElement, document.body]) e.classList.toggle('login-locked', kunci);
  // Hanya di halaman masuk: keyboard HP ikut mengecilkan layar, sehingga tombol Masuk tetap terjangkau.
  const v = document.querySelector('meta[name=viewport]'), k = ', interactive-widget=resizes-content'; v.content = v.content.replace(k, '') + (kunci ? k : '');
  scrollTo(0, 0);
}

/** Halaman yang dibiarkan terbuka melewati Tahun Baru mengambil data tahun yang baru. */
let cekGanti = 0;
function gantiTahun() {
  if (!store.db || !tahunBergeser() || Math.abs(Date.now() - cekGanti) < 60000) return;
  cekGanti = Date.now(); muatData().then(gambar).catch(() => {});
}

/** Jam HP berubah selagi portal terbuka: samakan lagi dengan server, lalu gambar ulang bila tidak ada isian yang terganggu. */
async function jamBerubah() { if (await sinkronJam() && store.db && !document.querySelector('dialog[open]') && !window.PORTAL?.belumSimpan?.()) gambar(); }
/** Satu halaman yang galat tidak boleh mengosongkan seluruh portal: menu tetap tampil dan ada tombol muat ulang. */
function isiHalaman(sub) {
  try { return tampil.render(sub); } catch (e) {
    console.error(e); tampil = { aksi: { muatUlang: () => location.reload() } };
    return html`<div class="kartu">${kosong('circle-alert', 'Halaman ini gagal ditampilkan', e.message, html`<button class="tombol tombol-garis mt-3" data-act="muatUlang">Muat ulang</button>`)}</div>`;
  }
}
function gambar() {
  // Isian yang masih ada tetap elemen yang sama, jadi fokus dan kursornya tidak hilang (lib/tambal.js). Selebihnya fokus dikembalikan,
  // kecuali ke <select>: di iPhone, memfokuskannya berarti membuka lagi menunya.
  const f = document.activeElement, fokus = f?.id && akar.contains(f) ? [f.id, f.selectionStart] : null;
  const gulir = Object.fromEntries([...akar.querySelectorAll('[data-gulir]')].map((e) => [e.dataset.gulir, [e.scrollLeft, e.scrollTop]]));
  store.perlu.clear(); gantiTahun();
  if (!store.db) { tampil = gerbang; tambal(akar, html`${pita()}${gerbang.render()}`); } else {
    const { r, sub } = jalur(); tampil = RUTE[r]; sinkronWarna(store.db.settings.tema_warna, store.uji, r === 'pengaturan'); sinkronSapaan(store.db.settings, store.uji); if (r !== 'pengaturan') { lepasSapaan(); lepasRonda(); }
    const bawah = BAWAH.map(([a, b, c]) => [a, b === 'IPL Warga' ? 'IPL' : b, c]), titip = jumlahTitip();
    tambal(akar, html`${pita()}${kopCetak()}<header class="atas">${pitaUji()}<div class="atas-isi"><img src="assets/logo-blok-c.png" alt="Logo Blok C" width="42" height="42"><div><strong>Kutabumi 7 Astina Blok C</strong><small>RT 002 / RW 016, Sukatani, Rajeg</small></div>
      ${jam('jam-atas')}${tombolTema()}<button type="button" class="tombol-menu khusus-hp ${!BAWAH.some(([a]) => a === r) && 'aktif'}" data-act="menu" aria-haspopup="dialog" aria-label="${BAWAH.some(([a]) => a === r) ? 'Menu' : 'Menu, halaman ini ada di dalamnya'}">${ikon('menu', 'w-6 h-6')}<span>Menu</span></button></div></header>
      <div class="rangka"><aside class="sisi">${menu(r)}</aside><div><main class="utama ${['ipl', 'keuangan', 'peta'].includes(r) && 'rapat'}" id="utama" tabindex="-1">${isiHalaman(sub)}</main><footer class="kaki">${kredit()} <span class="whitespace-nowrap">• ${tautanTentang()}</span></footer>${kakiCetak()}</div></div>
      <nav class="bawah" aria-label="Navigasi bawah">${bawah.map(([a, l, i]) => html`<a href="#/${a}" ${a === r && html`aria-current="page"`}>${ikon(i, 'w-6 h-6')}${l}${a === 'ronda' && titip ? html`<span class="hitungan lencana-bawah"><span aria-hidden="true">${titip > 99 ? '99+' : titip}</span><span class="sr-only"> (${titip} setoran menunggu konfirmasi)</span></span>` : ''}</a>`)}</nav>`);
  }
  isiSapaan(akar); kunciLayar(!store.db); warnaStatus(); gambarIkon(akar); ukurKepala(); amatiLekat(); jalankanJam(jamBerubah); tampil.setelah?.(akar);
  const tab = akar.querySelector('.subtab [aria-current]'); if (tab) tab.parentElement.scrollLeft = tab.offsetLeft - (tab.parentElement.clientWidth - tab.offsetWidth) / 2;
  for (const e of akar.querySelectorAll('[data-gulir]')) if (gulir[e.dataset.gulir] != null) [e.scrollLeft, e.scrollTop] = gulir[e.dataset.gulir];
  if (fokus && document.activeElement !== f) { const e = document.getElementById(fokus[0]); if (!e?.matches('select')) e?.focus({ preventScroll: true }); if (fokus[1] != null) try { e.setSelectionRange(fokus[1], fokus[1]); } catch { /* bukan isian teks */ } }
}
app.gambar = gambar;
// Pembaruan otomatis (js/versi.js) menunggu selama ada isian yang akan hilang bila halaman dimuat ulang.
if (window.PORTAL) window.PORTAL.belumSimpan = () => store.uji || Object.values(RUTE).some((h) => h.belumSimpan?.());

const UMUM = {
  tema: gantiTema, ...aksiUji, ulangTahun, pasang: () => pasangAplikasi(),
  tentang() { bukaTentang(); },
  async keluar() { if (store.uji) return aksiUji.ujiKeluar(); document.querySelector('dialog[open]')?.close(); gantiAnak(akar); try { await keluar(); } finally { history.replaceState(null, '', location.pathname); location.reload(); } },
  menu() {
    const d = dialog({ judul: 'Menu', lebar: 'laci', isi: html`<div class="flex flex-col min-h-full">${menu(jalur().r, MENU.filter((m) => !BAWAH.includes(m)))}</div>`, aksi: { keluar: UMUM.keluar, ujiMulai: UMUM.ujiMulai, pasang: (_, laci) => { laci.close(); return pasangAplikasi(); } } });
    kunciGulir(d);
    // Kuncinya dilepas sebelum berpindah halaman, jadi halaman tujuan langsung bisa digulir dari atas.
    d.addEventListener('click', (e) => { if (e.target.closest('a')) { d.close(); lepasGulir(); } });
  },
};
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]'); if (!b || !akar.contains(b)) return;
  const f = tampil.aksi?.[b.dataset.act] || UMUM[b.dataset.act]; if (f) sibuk(b, () => f(b));
});
akar.addEventListener('change', (e) => { const n = e.target.dataset?.ubah; if (n) tampil.ubah?.[n]?.(e.target.value, e.target); });
akar.addEventListener('input', (e) => { const n = e.target.dataset?.ketik; if (n) tampil.ubah?.[n]?.(e.target.value, e.target); });
akar.addEventListener('submit', (e) => { const n = e.target.dataset?.kirim; if (n) { e.preventDefault(); sibuk(e.target.querySelector('[type=submit]'), () => tampil.aksi[n](e.target)); } });
window.addEventListener('hashchange', () => { lepasGulir(); document.querySelector('dialog[open]')?.close(); gambar(); if (store.db) { scrollTo(0, 0); document.getElementById('utama')?.focus({ preventScroll: true }); } });

// Segarkan otomatis saat kembali ke aplikasi, kecuali ada formulir terbuka / absensi belum disimpan.
let terakhir = Date.now();
document.addEventListener('visibilitychange', async () => {
  if (!document.hidden && store.backend && !store.db) segarkanSapaan(akar);   // halaman masuk yang dibiarkan terbuka
  if (document.hidden || !ONLINE || !store.db || Math.abs(Date.now() - terakhir) < 60000 || document.querySelector('dialog[open]') || tampil.kotor?.()) return;
  terakhir = Date.now(); try { await muatData(); gambar(); } catch { /* tetap tampilkan data terakhir */ }
});

async function mulai() {
  const lanjutUji = adaUji(), jam = lanjutUji ? null : sinkronJam();   // tidak ditunggu: jam halaman masuk membetulkan diri begitu jawabannya tiba
  try {
    if (lanjutUji) await pulihkanUji(); else await mulaiStore();
    if (!await muatData()) await tungguSapaan(akar); else if (!store.db.waktu) await jam; if (document.readyState === 'loading') await new Promise((ok) => document.addEventListener('DOMContentLoaded', ok)); gambar(); window.PORTAL?.siap?.(toast); } catch (e) {
    console.error(e);
    akar.innerHTML = html`<div class="memuat"><img src="assets/logo-blok-c.png" width="96" height="96" alt=""><p class="text-center px-6">${e.message}</p><button class="tombol tombol-utama" id="ulang">Coba lagi</button>${lanjutUji && html`<button class="tombol tombol-garis" id="lepas-uji">Keluar &amp; Reset Uji Coba</button>`}</div>`;
    document.getElementById('lepas-uji')?.addEventListener('click', aksiUji.ujiKeluar);
    document.getElementById('ulang').onclick = () => location.reload();
  }
}
siapkanPwa(); mulai();
