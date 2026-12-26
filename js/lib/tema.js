// Mode Terang / Gelap. Terang adalah bawaan; pilihan disimpan di browser.
// Nilai awal dipasang js/awal.js agar layar tidak berkedip.
// Tema warna portal (data-warna) terpisah: satu pilihan Master Admin untuk semua orang, tersimpan di settings.tema_warna.
import { html, ikon } from './util.js?v=20261226-11';

const KUNCI = 'kb7c_tema', akar = document.documentElement;
const gelap = () => akar.dataset.tema === 'gelap';
const label = () => `Ganti ke Mode ${gelap() ? 'Terang' : 'Gelap'}`;
export const tombolTema = (kelas = '') => html`<button type="button" class="tombol-ikon tombol-tema ${kelas}" data-act="tema" aria-label="${label()}" title="${label()}">${ikon('moon', 'w-5 h-5 ikon-bulan')}${ikon('sun', 'w-5 h-5 ikon-matahari')}</button>`;
function pasang(tema) {
  akar.dataset.tema = tema; warnaStatus();
  // Tombol diperbarui di tempat supaya isian yang sedang diketik tidak hilang.
  for (const b of document.querySelectorAll('[data-act=tema]')) { b.title = label(); b.setAttribute('aria-label', label()); }
}
/** Warna bilah status HP: menyatu dengan latar halaman masuk, atau dengan kepala portal yang warnanya sama di kedua mode. */
export function warnaStatus() {
  document.querySelector('meta[name=theme-color]').content = window.BILAH_TEMA[akar.dataset.warna][!document.body.classList.contains('login-locked') ? 2 : gelap() ? 1 : 0];
}
export function gantiTema() {
  const t = gelap() ? 'terang' : 'gelap'; pasang(t);
  try { localStorage.setItem(KUNCI, t); } catch { /* penyimpanan diblokir: berlaku sampai halaman ditutup */ }
}
window.addEventListener('storage', (e) => { if (e.key === KUNCI) pasang(e.newValue === 'gelap' ? 'gelap' : 'terang'); });

/** Kode, nama, dan nuansanya. contoh = latar, aksen, dan teks untuk mode terang lalu gelap. Kode yang sama dijaga public.simpan_tema_warna di supabase/schema.sql. */
export const TEMA_WARNA = [
  { kode: 'biru', nama: 'Biru Samudra', ket: 'Warna asli portal. Tenang, jelas, dan cocok sepanjang tahun.', contoh: ['#E6ECF5', '#0D2447', '#2F6FD6', '#131F33', '#2F5FA8', '#8DB4F0'] },
  { kode: 'hijau', nama: 'Hijau Zamrud', ket: 'Adem dan segar, pas untuk Ramadan dan Lebaran.', contoh: ['#E3EEE9', '#0B5A45', '#0D8465', '#11221C', '#177559', '#6FD3B0'] },
  { kode: 'merah', nama: 'Merah Marun', ket: 'Teduh dan berwibawa, pas untuk suasana 17 Agustus.', contoh: ['#F4E9EA', '#7A1F35', '#B8405E', '#291C1D', '#A03A53', '#EFA6B5'] },
  { kode: 'ungu', nama: 'Ungu Indigo', ket: 'Modern, bersih, dan profesional.', contoh: ['#EAEAF6', '#4338A8', '#6A5BE2', '#1E1D32', '#5E53C9', '#B0A8F8'] },
  { kode: 'emas', nama: 'Emas Hangat', ket: 'Cokelat keemasan, serasi dengan logo perumahan.', contoh: ['#F2EBE0', '#7A5510', '#A06F12', '#261D10', '#886118', '#E2BE73'] },
];
export const namaTema = (kode) => TEMA_WARNA.find((t) => t.kode === kode)?.nama;
let resmi = akar.dataset.warna, coba = null, tercatat = '';
/** Kode yang sedang dicoba Master Admin, atau null bila yang tampil adalah tema resmi. */
export const temaDicoba = () => coba;
export const temaResmi = () => resmi;
const tampilkan = () => { const w = coba || resmi; if (akar.dataset.warna !== w) akar.dataset.warna = w; warnaStatus(); };
/** Pratinjau di layar ini saja; tidak disimpan di mana pun. */
export function cobaTema(kode) { coba = kode && kode !== resmi ? kode : null; tampilkan(); }
/** Dipanggil setiap menggambar portal. Salinan Mode Uji Coba dipisah supaya percobaan tidak terbawa ke portal asli. */
export function sinkronWarna(kode, uji, bolehCoba) {
  resmi = namaTema(kode) ? kode : 'biru'; if (!bolehCoba || coba === resmi) coba = null; tampilkan();
  const catatan = `${uji ? 'uji' : 'asli'}:${resmi}`; if (catatan === tercatat) return; tercatat = catatan;
  try { uji ? sessionStorage.setItem('kb7c_uji_warna', resmi) : localStorage.setItem('kb7c_tema_warna', resmi); } catch { /* penyimpanan diblokir: warna menyusul setelah data termuat */ }
}
