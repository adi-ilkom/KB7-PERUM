// Pita Sapaan Momen: satu kalimat yang ditulis manual oleh Master Admin (settings.sapaan_aktif dan sapaan_teks).
// Hanya tampil di Beranda dan Halaman Masuk. Teksnya selalu dipasang lewat textContent, bukan disisipkan sebagai HTML.
import { html } from './util.js?v=20261227-31';
import { store } from '../data/store.js?v=20261227-31';

export const MAKS_SAPAAN = 70;
const KUNCI = 'kb7c_sapaan';
/** Satu baris tanpa spasi berlebih. Karakter tak kasatmata yang bisa mengacaukan arah tulisan ikut dibuang. Padanannya di public.simpan_sapaan_momen, supabase/schema.sql. */
export const rapiSapaan = (t) => String(t ?? '').replace(/[\u200B\u2060\uFEFF\u202A-\u202E\u2066-\u2069]/g, '').replace(/[\u0001-\u001F\u007F-\u009F\s]+/g, ' ').trim();
const olah = (d) => { const teks = rapiSapaan(d?.teks); return { aktif: d?.aktif === true && !!teks, teks }; };

// Salinan terakhir di perangkat ini, supaya Halaman Masuk langsung menampilkannya tanpa kedip. null = belum pernah tahu.
let kini = null;
try { const c = JSON.parse(localStorage.getItem(KUNCI)); if (c) kini = olah(c); } catch { /* rusak atau diblokir: menunggu jawaban server */ }
/** Data Mode Uji Coba tidak pernah ditulis ke salinan ini, jadi percobaan tidak terbawa ke portal asli. */
function catat(d) {
  const baru = olah(d); if (kini && kini.aktif === baru.aktif && kini.teks === baru.teks) return;
  kini = baru; try { localStorage.setItem(KUNCI, JSON.stringify(baru)); } catch { /* penyimpanan diblokir: berlaku sampai halaman ditutup */ }
}
/** Dipanggil setiap menggambar portal, dengan settings yang datang bersama data awal. */
export const sinkronSapaan = (s, uji) => { if (!uji) catat({ aktif: s.sapaan_aktif, teks: s.sapaan_teks }); };

/** Kotaknya selalu kosong saat dirangkai; teksnya diisi isiSapaan() sebelum layar sempat tampil. */
export const kotakSapaan = (tempat) => html`<div class="sapaan sapaan-${tempat}" role="note" aria-label="Sapaan pengurus"><p data-sapaan="${tempat}"></p></div>`;
const teksUntuk = (tempat) => tempat === 'masuk' ? kini?.teks : store.db?.settings.sapaan_teks;
export function isiSapaan(akar) { for (const p of akar.querySelectorAll('[data-sapaan=masuk],[data-sapaan=beranda]')) p.textContent = rapiSapaan(teksUntuk(p.dataset.sapaan)); }
export const sapaanBeranda = () => olah({ aktif: store.db.settings.sapaan_aktif, teks: store.db.settings.sapaan_teks }).aktif && html`<div class="sapaan-lekat">${kotakSapaan('beranda')}</div>`;
export const sapaanMasuk = () => kini?.aktif && kotakSapaan('masuk');

/** Mengganti hanya pita di Halaman Masuk. Halamannya tidak digambar ulang, supaya PIN yang sedang diketik tidak hilang. */
function pasangMasuk(akar) {
  const isi = akar.querySelector('.gerbang-isi'); if (!isi) return;
  const lama = isi.querySelector('.sapaan'); isi.classList.toggle('ada-sapaan', !!kini?.aktif);
  if (!kini?.aktif) return lama?.remove();
  if (!lama) { const t = document.createElement('template'); t.innerHTML = kotakSapaan('masuk'); isi.querySelector('.waktu-masuk').after(t.content); }
  isiSapaan(isi);
}
let terakhir = -Infinity;
/** Menanyakan sapaan terbaru ke server untuk Halaman Masuk. Gagal (luring, atau migrasinya belum dijalankan) = tetap memakai salinan terakhir. */
export async function segarkanSapaan(akar) {
  if (store.db || store.uji || performance.now() - terakhir < 30000) return; terakhir = performance.now();
  try { const d = await store.backend.sapaan(); if (store.db || store.uji) return; catat(d); pasangMasuk(akar); } catch { /* sapaan tidak boleh mengganggu halaman masuk */ }
}
/** Perangkat yang baru pertama kali membuka portal menunggu sebentar, supaya kartu masuk tidak bergeser setelah tampil. */
export const tungguSapaan = (akar) => { const p = segarkanSapaan(akar); return kini ? undefined : Promise.race([p, new Promise((ok) => setTimeout(ok, 900))]); };
