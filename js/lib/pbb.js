// Aturan dokumen PBB yang dipakai halaman (views/pbb.js), Supabase (data/online.js), dan mesin lokal (data/demo.js).
// Batas sebenarnya dijaga bucket Storage dan RPC di supabase/schema.sql.
import { bytesBlob } from './lawas.js?v=20261231-11';
export const JUDUL_PBB = 'Daftar NOP PBB';
export const MAKS_PDF = 5 * 1048576;
/** Tipe akun yang boleh mengunggah, mengganti, dan menghapus. */
export const PENGELOLA_PBB = ['master_admin', 'rt', 'bendahara'];
const SALAH = 'File harus berformat PDF (.pdf). Foto, Word, dan Excel belum bisa diunggah.';
/** Memeriksa file sebelum dikirim: nama, jenis, ukuran, lalu tanda "%PDF-" di awal isinya. */
export async function periksaPdf(f) {
  if (!f) throw new Error('Pilih file PDF terlebih dahulu.');
  if (!/\.pdf$/i.test(f.name) || !['', 'application/pdf'].includes(f.type)) throw new Error(SALAH);
  if (f.name.length > 255) throw new Error('Nama file terlalu panjang. Persingkat dulu namanya.');
  if (!f.size) throw new Error('File ini kosong. Pilih file PDF lain.');
  if (f.size > MAKS_PDF) throw new Error(`Ukuran file ${ukuranBerkas(f.size)}, melebihi batas 5 MB. Perkecil dulu PDF-nya, lalu pilih lagi.`);
  if (!new TextDecoder('latin1').decode(await bytesBlob(f.slice(0, 1024))).includes('%PDF-')) throw new Error('Isi file ini bukan PDF yang sah, walaupun namanya .pdf.');
}
export function ukuranBerkas(b) {
  const f = (n, d) => n.toLocaleString('id-ID', { maximumFractionDigits: d });
  return b < 1024 ? `${b} byte` : b < 1048576 ? `${f(b / 1024, 0)} KB` : `${f(b > MAKS_PDF ? Math.ceil(b / 10485.76) / 100 : b / 1048576, 2)} MB`;
}
/** Nama acak di Storage. Nama asli file disimpan terpisah dan dipakai saat diunduh. */
export const namaAcak = () => (crypto.randomUUID?.() ?? [...crypto.getRandomValues(new Uint8Array(16))].map((b, i) => b.toString(16).padStart(2, '0') + ([3, 5, 7, 9].includes(i) ? '-' : '')).join('')) + '.pdf';
