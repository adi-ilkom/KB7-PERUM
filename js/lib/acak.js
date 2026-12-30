// Aturan murni pembuat jadwal ronda (tanpa DOM). Regu: { ketua: id|null, anggota: [id] }.
import { HURUF } from './logic.js?v=20261230-14';

export const MAKS_REGU = HURUF.length, MIN_REGU = 2;
/** Regu tidak pernah lebih banyak dari pesertanya, jadi tidak ada regu kosong. */
export const batasRegu = (n, peserta) => Math.max(MIN_REGU, Math.min(MAKS_REGU, peserta, n));
/** Bilangan acak 0..n-1 tanpa bias (nilai di luar kelipatan n dibuang). */
function acakSampai(n) {
  const batas = Math.floor(2 ** 32 / n) * n, a = new Uint32Array(1);
  do crypto.getRandomValues(a); while (a[0] >= batas);
  return a[0] % n;
}
/** Fisher-Yates. */
export function kocok(daftar) {
  const h = [...daftar];
  for (let i = h.length - 1; i > 0; i--) { const j = acakSampai(i + 1); [h[i], h[j]] = [h[j], h[i]]; }
  return h;
}
export const isiRegu = (r) => r.ketua ? [r.ketua, ...r.anggota] : r.anggota;
/** Ketua tetap di tempat; peserta lain diacak rata, selisih antar regu maksimal satu orang. */
export function acakRegu(regu, peserta) {
  const n = regu.length; if (peserta.length < n) throw new Error(`Peserta ronda (${peserta.length} orang) lebih sedikit dari jumlah regu (${n}). Kurangi jumlah regu.`);
  const ketua = new Set(regu.map((r) => r.ketua).filter(Boolean)), antre = kocok(peserta.filter((id) => !ketua.has(id)));
  const dasar = Math.floor(peserta.length / n), lebih = new Set(kocok(regu.map((_, i) => i)).slice(0, peserta.length % n));
  return regu.map((r, i) => ({ ketua: r.ketua, anggota: antre.splice(0, dasar + lebih.has(i) - !!r.ketua) }));
}
/** Jumlah regu supaya isinya sedekat mungkin dengan target orang per regu. */
export const reguDariTarget = (peserta, target) => batasRegu(Math.round(peserta / Math.max(1, target)), peserta);
export const aturJumlah = (regu, n) => Array.from({ length: n }, (_, i) => regu[i] || { ketua: null, anggota: [] });
/** Buang yang bukan peserta lagi, dan yang tercatat dua kali. */
export function rapikan(regu, peserta) {
  const boleh = new Set(peserta), ambil = (id) => boleh.delete(id);
  return regu.map((r) => ({ ketua: r.ketua && ambil(r.ketua) ? r.ketua : null, anggota: r.anggota.filter(ambil) }));
}
const ganti = (regu, peta) => regu.map((r) => ({ ketua: peta(r.ketua), anggota: r.anggota.map(peta) }));
/** Tukar posisi dua orang (termasuk posisi Ketua). Yang belum masuk regu bertukar tempat dengan yang sudah. */
export const tukar = (regu, a, b) => ganti(regu, (id) => id === a ? b : id === b ? a : id);
export const keluarkan = (regu, id) => regu.map((r) => ({ ketua: r.ketua === id ? null : r.ketua, anggota: r.anggota.filter((x) => x !== id) }));
export const pindah = (regu, id, ke) => keluarkan(regu, id).map((r, i) => i === ke ? { ...r, anggota: [...r.anggota, id] } : r);
/** Tetapkan ketua. Ketua lama menempati posisi yang ditinggalkan ketua baru, jadi tidak ada nama hilang. */
export function jadikanKetua(regu, i, id) {
  const lama = regu[i].ketua; if (lama === id) return regu;
  if (!id) return regu.map((r, k) => k === i && lama ? { ketua: null, anggota: [lama, ...r.anggota] } : r);
  if (lama && regu.some((r) => isiRegu(r).includes(id))) return tukar(regu, lama, id);
  return keluarkan(regu, id).map((r, k) => k === i ? { ketua: id, anggota: lama ? [lama, ...r.anggota] : r.anggota } : r);
}
