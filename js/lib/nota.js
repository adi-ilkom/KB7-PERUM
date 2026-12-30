// Foto nota pengeluaran: dikecilkan di HP sebelum dikirim, dan ditampilkan di dalam dialog.
import { html, ikon } from './util.js?v=20261230-16';
import { dialog, gambarIkon } from './ui.js?v=20261230-16';
import { namaAcak } from './pbb.js?v=20261230-16';
import { store } from '../data/store.js?v=20261230-16';

/** Sama dengan batas bucket nota-kas di supabase/schema.sql. */
export const MAKS_NOTA = 1048576;
/** Sasaran hasil 150–250 KB. Batas atasnya pasti; nota polos boleh di bawah 150 KB karena memperbesarnya tidak menambah ketajaman. */
const MAKS_HASIL = 250000, CUKUP = 215000, MUTU_ATAS = .92, MUTU_BAWAH = .55;
/** Sisi terpanjang. Yang lebih kecil baru dicoba bila mutunya harus turun sampai tulisan mulai kabur. */
const SISI = [1400, 1200, 1000, 800];
const keJpeg = (c, mutu) => new Promise((ok) => c.toBlob(ok, 'image/jpeg', mutu));
const kanvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
/** Diperkecil separuh demi separuh supaya tulisan kecil tidak patah-patah. */
function gambarKe(g, w0, h0, sisi) {
  const s = Math.min(1, sisi / Math.max(w0, h0)), w = w0 * s, h = h0 * s; let dari = g, dw = w0, dh = h0;
  for (;;) {
    const akhir = dw / 2 <= w, c = kanvas(akhir ? w : dw / 2, akhir ? h : dh / 2), x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(dari, 0, 0, c.width, c.height);
    if (dari !== g) dari.width = dari.height = 0;   // memori kanvas di HP terbatas
    if (akhir) return c; dari = c; dw = c.width; dh = c.height;
  }
}
/** JPEG terbesar yang masih muat di MAKS_HASIL. Selalu disimpan ulang, termasuk foto yang sudah kecil, supaya lokasi GPS di file asli tidak ikut terunggah. */
async function kecilkan(f) {
  const url = URL.createObjectURL(f), g = new Image();
  try {
    try { await new Promise((ok, gagal) => { g.onload = ok; g.onerror = gagal; g.src = url; }); } catch { throw new Error('Foto ini tidak bisa dibaca browser. Pakai foto JPG atau PNG. Foto HEIC dari iPhone bisa dikirim lewat tangkapan layar.'); }
    for (const sisi of SISI) {
      const c = gambarKe(g, g.naturalWidth, g.naturalHeight, sisi), muat = (b) => b && b.size <= MAKS_HASIL;
      try {
        const bagus = await keJpeg(c, MUTU_ATAS); if (muat(bagus)) return bagus;
        let hasil = await keJpeg(c, MUTU_BAWAH), bawah = MUTU_BAWAH, atas = MUTU_ATAS; if (!muat(hasil)) continue;
        for (let i = 0; i < 5 && hasil.size < CUKUP; i++) { const m = (bawah + atas) / 2, b = await keJpeg(c, m); if (muat(b)) { hasil = b; bawah = m; } else atas = m; }
        return hasil;
      } finally { c.width = c.height = 0; }
    }
    throw new Error('Foto ini terlalu besar. Coba foto ulang.');
  } finally { URL.revokeObjectURL(url); }
}
/** Hasil per file, supaya foto yang diolah saat dipilih tidak diolah lagi saat disimpan. */
const olahan = new WeakMap();
function siapkanNota(f) {
  if (!olahan.has(f)) { const p = kecilkan(f); olahan.set(f, p); p.catch(() => olahan.delete(f)); }
  return olahan.get(f);
}
const BANTUAN = 'Bisa dilihat semua warga. Fotonya dikecilkan otomatis.';
/** Kolom formulir untuk melampirkan foto. */
export const kolomNota = { tipe: 'info', isi: html`<label for="f-nota">Foto nota (opsional)</label><input class="isian isian-berkas" type="file" id="f-nota" accept="image/*" aria-describedby="info-nota"><p class="bantuan" id="info-nota" role="status">${BANTUAN}</p>` };
document.addEventListener('change', async (e) => {
  if (e.target.id !== 'f-nota') return;
  const input = e.target, f = input.files[0], info = input.parentElement.querySelector('#info-nota');
  const tulis = (teks, kelas = '') => { info.textContent = teks; info.className = `bantuan ${kelas}`; };
  if (!f) return tulis(BANTUAN);
  tulis('Mengecilkan foto…');
  let isi; try { const b = await siapkanNota(f); isi = [`Foto siap diunggah • ${Math.max(1, Math.round(b.size / 1000))} KB`, 'nota-siap']; } catch (x) { isi = [x.message, 'nota-gagal']; }
  if (input.files[0] === f) tulis(...isi);   // foto sudah diganti selagi diolah
});
/**
 * Menyimpan catatan beserta fotonya. kirim(path) memanggil RPC. Foto yang sama tidak diunggah dua kali saat tombol simpan ditekan lagi,
 * dan dibuang lagi bila pencatatannya ditolak server.
 */
export function penyimpanNota() {
  let lama = null, path = '';
  return async (d, kirim) => {
    const f = d.querySelector('#f-nota').files[0] || null, { nota } = store.backend;
    if (f !== lama) { path = ''; lama = null; }
    if (f && !path) { const p = namaAcak().replace(/pdf$/, 'jpg'); await nota.unggah(p, await siapkanNota(f)); path = p; lama = f; }
    // Jawaban yang hilang di jalan mungkin sudah tersimpan, jadi fotonya dibiarkan untuk kiriman ulang.
    try { return await kirim(path || undefined); } catch (e) { if (path && !/mungkin sudah tersimpan/.test(e.message)) { nota.buang(path).catch(() => {}); path = ''; lama = null; } throw e; }
  };
}
export async function lihatNota(path) {
  const url = URL.createObjectURL(await store.backend.nota.berkas(path));
  const d = dialog({ judul: 'Foto Nota', isi: html`<img class="foto-nota" src="${url}" alt="Foto nota">`, kaki: html`<button type="button" class="tombol tombol-garis" data-tutup>${ikon('x')}Tutup</button>`, saatTutup: () => URL.revokeObjectURL(url) }); gambarIkon(d);
}
