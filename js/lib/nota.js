// Foto nota pengeluaran: dikecilkan di HP sebelum dikirim, dan ditampilkan di dalam dialog.
import { html, ikon } from './util.js?v=20261230-3';
import { dialog, gambarIkon } from './ui.js?v=20261230-3';
import { namaAcak } from './pbb.js?v=20261230-3';
import { store } from '../data/store.js?v=20261230-3';

/** Sama dengan batas bucket nota-kas di supabase/schema.sql. */
export const MAKS_NOTA = 1048576;
const SISI = 1400;
/** Menjadi JPEG dengan sisi terpanjang 1400 piksel, biasanya 100–300 KB. */
async function kecilkan(f) {
  const url = URL.createObjectURL(f), g = new Image();
  try { await new Promise((ok, gagal) => { g.onload = ok; g.onerror = gagal; g.src = url; }); } catch { throw new Error('Foto ini tidak bisa dibaca. Pakai foto JPG atau PNG.'); } finally { setTimeout(() => URL.revokeObjectURL(url), 1000); }
  const s = Math.min(1, SISI / Math.max(g.naturalWidth, g.naturalHeight)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(g.naturalWidth * s)); c.height = Math.max(1, Math.round(g.naturalHeight * s));
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(g, 0, 0, c.width, c.height);
  for (const mutu of [.75, .55, .35]) { const b = await new Promise((ok) => c.toBlob(ok, 'image/jpeg', mutu)); if (b && b.size <= MAKS_NOTA) return b; }
  throw new Error('Foto ini terlalu besar. Coba foto ulang.');
}
/** Kolom formulir untuk melampirkan foto. */
export const kolomNota = { tipe: 'info', isi: html`<label for="f-nota">Foto nota (opsional)</label><input class="isian isian-berkas" type="file" id="f-nota" accept="image/*"><p class="bantuan">Bisa dilihat semua warga. Fotonya dikecilkan otomatis.</p>` };
/**
 * Menyimpan catatan beserta fotonya. kirim(path) memanggil RPC. Foto yang sama tidak diunggah dua kali saat tombol simpan ditekan lagi,
 * dan dibuang lagi bila pencatatannya ditolak server.
 */
export function penyimpanNota() {
  let lama = null, path = '';
  return async (d, kirim) => {
    const f = d.querySelector('#f-nota').files[0] || null, { nota } = store.backend;
    if (f !== lama) { path = ''; lama = null; }
    if (f && !path) { const p = namaAcak().replace(/pdf$/, 'jpg'); await nota.unggah(p, await kecilkan(f)); path = p; lama = f; }
    // Jawaban yang hilang di jalan mungkin sudah tersimpan, jadi fotonya dibiarkan untuk kiriman ulang.
    try { return await kirim(path || undefined); } catch (e) { if (path && !/mungkin sudah tersimpan/.test(e.message)) { nota.buang(path).catch(() => {}); path = ''; lama = null; } throw e; }
  };
}
export async function lihatNota(path) {
  const url = URL.createObjectURL(await store.backend.nota.berkas(path));
  const d = dialog({ judul: 'Foto Nota', isi: html`<img class="foto-nota" src="${url}" alt="Foto nota">`, kaki: html`<button type="button" class="tombol tombol-garis" data-tutup>${ikon('x')}Tutup</button>`, saatTutup: () => URL.revokeObjectURL(url) }); gambarIkon(d);
}
