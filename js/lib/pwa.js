// Pasang Aplikasi (PWA): pendaftaran Service Worker, tombol pintar, dan panduan per jenis HP.
// Semua tombol berada dalam [data-pasang] dan disembunyikan lewat kelas .terpasang di <html>, jadi tidak perlu menggambar ulang layar.
import { html, ikon, salin } from './util.js?v=20261227-34';
import { dialog, toast } from './ui.js?v=20261227-34';
import { pantauMedia } from './lawas.js?v=20261227-34';

const KUNCI = 'kb7c_terpasang', ALAMAT = 'https://blokc.adiputra.org', akar = document.documentElement;
const MODE = ['standalone', 'fullscreen', 'minimal-ui'].map((m) => matchMedia(`(display-mode: ${m})`));
const sebagaiAplikasi = () => navigator.standalone === true || MODE.some((m) => m.matches);
const ingat = (ya) => { try { ya ? localStorage.setItem(KUNCI, '1') : localStorage.removeItem(KUNCI); } catch { /* penyimpanan diblokir */ } };
const pernah = () => { try { return localStorage.getItem(KUNCI) === '1'; } catch { return false; } };
// Penanda hanya dipakai di browser yang mengirim beforeinstallprompt lagi setelah aplikasi dihapus; di browser lain tombolnya bisa hilang selamanya.
const bisaPulih = 'onbeforeinstallprompt' in window;
const segarkan = () => akar.classList.toggle('terpasang', sebagaiAplikasi() || (bisaPulih && pernah()));

let tawaran = null;
function terima(e) { e.preventDefault(); tawaran = e; ingat(false); segarkan(); }   // ditawarkan = belum (atau tidak lagi) terpasang

export function siapkanPwa() {
  if (sebagaiAplikasi() && bisaPulih) ingat(true);
  segarkan(); for (const m of MODE) pantauMedia(m, segarkan);
  // Tawaran yang datang sebelum modul ini siap ditampung skrip kecil di index.html.
  if (window.TAWARAN_PASANG) terima(window.TAWARAN_PASANG);
  addEventListener('beforeinstallprompt', terima);
  addEventListener('appinstalled', () => {
    tawaran = null; ingat(true); akar.classList.add('terpasang'); document.querySelector('.dialog-pasang')?.close();
    toast('Aplikasi berhasil dipasang di layar utama');
  });
  navigator.getInstalledRelatedApps?.().then((a) => { if (a.length) { ingat(true); akar.classList.add('terpasang'); } }).catch(() => {});
  // updateViaCache none: sw.js selalu diperiksa ke server.
  navigator.serviceWorker?.register('sw.js', { updateViaCache: 'none' }).catch((e) => console.warn('Service Worker tidak terdaftar:', e.message));
}

/** Jenis perangkat dan browser. Dipisah supaya mudah diuji. */
export function kenali(ua = navigator.userAgent, sentuh = navigator.maxTouchPoints, w = window) {
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && sentuh > 1), android = /Android/i.test(ua);
  const dalam = /FBAN|FBAV|FB_IAB|Instagram|WhatsApp|Telegram|\bLine\/|MicroMessenger|TikTok|musical_ly|BytedanceWebview|Twitter|; wv\)/i.test(ua) || !!w.TelegramWebviewProxy || (ios && !/Safari\//.test(ua));
  if ((ios || android) && dalam) return { jenis: 'dalam', ios };
  if (ios) return { jenis: /CriOS|FxiOS|EdgiOS|OPiOS|OPT\/|GSA\/|DuckDuckGo|YaBrowser/.test(ua) ? 'ios-lain' : 'safari', ipad: !/iPhone|iPod/.test(ua) };
  if (android) return { jenis: 'android', nama: /SamsungBrowser/.test(ua) ? 'samsung' : /Firefox/.test(ua) ? 'firefox' : 'chrome' };
  return { jenis: 'komputer', nama: /Firefox/.test(ua) ? 'firefox' : /Chrome|Edg/.test(ua) ? 'chrome' : /Safari/.test(ua) ? 'safari' : 'lain' };
}
const langkah = (daftar) => html`<ol class="langkah-pasang">${daftar.map(([ik, isi], i) => html`<li><span class="langkah-ikon">${ikon(ik, 'w-7 h-7')}</span><p><small>Langkah ${i + 1}</small>${isi}</p></li>`)}</ol>`;
function panduan(k) {
  if (k.jenis === 'dalam') return { tautan: true, isi: html`<p>Anda sedang membuka dari browser dalam aplikasi. Ketuk titik tiga di pojok lalu pilih <b>Buka di ${k.ios ? 'Safari' : 'Chrome'}</b> (${k.ios ? 'iPhone' : 'Android'}) agar bisa memasang aplikasi.</p>
    <p class="bantuan">Pilihan itu tidak ada? Salin tautan di bawah, lalu tempel di ${k.ios ? 'Safari' : 'Chrome'}.</p>` };
  if (k.jenis === 'safari') return { isi: html`${langkah([['share', html`Ketuk ikon <b>Bagikan</b> (kotak dengan panah ke atas) di bagian ${k.ipad ? 'atas' : 'bawah'} Safari.`], ['square-plus', html`Geser dan pilih <b>Tambah ke Layar Utama</b> <i>(Add to Home Screen)</i>, lalu ketuk <b>Tambah</b>.`]])}
    <p class="bantuan">Ikon Bagikan tidak terlihat? Ketuk tombol <b>•••</b> di Safari lebih dulu.</p>` };
  if (k.jenis === 'ios-lain') return { tautan: true, isi: html`<p>Di iPhone dan iPad, aplikasi dipasang lewat <b>Safari</b>.</p>${langkah([['copy', html`Ketuk <b>Salin Tautan</b> di bawah, lalu buka <b>Safari</b> dan tempel di kolom alamat.`], ['share', html`Ketuk ikon <b>Bagikan</b>, pilih <b>Tambah ke Layar Utama</b>, lalu ketuk <b>Tambah</b>.`]])}` };
  if (k.jenis === 'android') return { isi: html`${langkah(k.nama === 'samsung' ? [['menu', html`Ketuk ikon <b>menu ☰</b> di pojok kanan bawah.`], ['square-plus', html`Pilih <b>Tambahkan halaman ke</b>, lalu <b>Layar utama</b>.`]]
    : [['ellipsis-vertical', html`Ketuk ikon titik tiga <b>⋮</b> di pojok browser.`], ['square-plus', html`Pilih <b>Instal aplikasi</b> atau <b>Tambahkan ke layar utama</b>, lalu ketuk <b>Instal</b>.`]])}
    <p class="bantuan">Pilihan itu tidak ada? Mungkin aplikasinya sudah terpasang. Cari ikon <b>Blok C KB7</b> di HP Anda.</p>` };
  if (k.nama === 'chrome') return { isi: langkah([['monitor-down', html`Klik ikon <b>Instal</b> di ujung kanan kolom alamat, atau buka menu browser.`], ['square-plus', html`Pilih <b>Instal Blok C KB7</b> atau <b>Instal halaman ini sebagai aplikasi</b>.`]]) };
  if (k.nama === 'safari') return { isi: langkah([['share', html`Di Safari, buka menu <b>File</b>.`], ['square-plus', html`Pilih <b>Tambah ke Dock</b>, lalu klik <b>Tambah</b>.`]]) };
  return { tautan: true, isi: html`<p>Browser ini belum bisa memasang aplikasi. Buka portal lewat <b>Chrome</b> atau <b>Edge</b>, lalu klik <b>Pasang Aplikasi</b> lagi.</p>` };
}
export async function pasangAplikasi() {
  if (tawaran) {
    const t = tawaran; tawaran = null;   // satu tawaran hanya bisa dipakai sekali
    try { await t.prompt(); await t.userChoice; return; } catch { /* tawaran kedaluwarsa: tampilkan panduan */ }
  }
  const p = panduan(kenali());
  dialog({ judul: 'Pasang Aplikasi', lebar: 'dialog-kecil dialog-pasang', isi: html`<div class="grid gap-3">${p.isi}</div>`,
    kaki: html`${p.tautan && html`<button type="button" class="tombol tombol-utama" data-act="salin">${ikon('copy')}Salin Tautan</button>`}<button type="button" class="tombol tombol-garis" data-tutup>Tutup</button>`,
    aksi: { salin: async () => { await salin(ALAMAT); toast('Tautan disalin.'); } } });
}
/** Di kaki halaman masuk, sebaris dengan Tentang Sistem. Pemisahnya ikut tersembunyi. */
export const tautanPasang = () => html`<span data-pasang> <span aria-hidden="true">•</span> <button type="button" class="tautan tautan-pasang" data-act="pasang">${ikon('smartphone')}Pasang Aplikasi</button></span>`;
export const tombolPasang = () => html`<button type="button" data-pasang data-act="pasang">${ikon('smartphone')}<span>Pasang Aplikasi</span></button>`;
