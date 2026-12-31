// Aturan Struktur Pengurus yang dipakai halaman (views/struktur.js) dan mesin lokal (data/demo.js).
import { nomorWA, uraiRumah, alamat } from './util.js?v=20261231-11';

/** Kelompok bawaan menurut urutan tampil, beserta saran jabatannya. Admin tetap bebas mengetik nama lain. */
export const KERANGKA = {
  'Pengurus Inti': ['Ketua RW', 'Ketua RT', 'Wakil Ketua RT', 'Sekretaris', 'Bendahara'],
  Penasehat: ['Penasehat', 'Pelindung', 'Tokoh Masyarakat'],
  'Seksi-Seksi': ['Seksi Keamanan & Ketertiban', 'Seksi Kebersihan & Lingkungan', 'Seksi Pembangunan & Sarana Prasarana', 'Seksi Sosial & Kerohanian', 'Seksi Humas & Informasi', 'Seksi Pemuda & Olahraga', 'Seksi Pemberdayaan Perempuan / PKK', 'Seksi Perlengkapan / Aset'],
};
const BAWAAN = Object.keys(KERANGKA);
/** [[kelompok, pengurus[]]] yang ada isinya saja: kelompok bawaan dulu, lalu kelompok buatan Admin menurut abjad. */
export function kelompokkan(daftar) {
  const nama = [...new Set(daftar.map((x) => x.kelompok))], lain = nama.filter((k) => !BAWAAN.includes(k)).sort((a, b) => a.localeCompare(b, 'id'));
  return [...BAWAAN.filter((k) => nama.includes(k)), ...lain].map((k) => [k, daftar.filter((x) => x.kelompok === k).sort((a, b) => a.urutan - b.urutan)]);
}
/** Nomor HP Indonesia dalam bentuk 08...; kosong tetap kosong. Padanan privat.rapi_hp. */
export function rapiHp(v) {
  if (!String(v ?? '').trim()) return '';
  const h = nomorWA(v).replace(/^620*/, '0'); if (!/^08\d{7,12}$/.test(h)) throw new Error('Nomor HP/WA tidak valid. Contoh: 081234567890.'); return h;
}
/** Seperti rapiHp, tetapi nomor yang tidak valid menjadi kosong. Padanan privat.hp_aman. */
export const hpAman = (v) => { try { return rapiHp(v); } catch (e) { return ''; } };
/** '081234567890' -> '0812-3456-7890' */
export const tampilHp = (h) => h.replace(/^(\d{4})(\d{4})(\d+)$/, '$1-$2-$3');
/** 'c1/11' menjadi 'Blok C1 No. 11'; alamat di luar Blok C (mis. 'RT 05/016') dibiarkan apa adanya. */
export const rapiAlamat = (v) => /^(blok|c\s?\d)/i.test(v) && uraiRumah(v) ? alamat(v) : v;
