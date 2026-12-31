// Menyaring data lengkap menjadi bentuk yang sama dengan kiriman server: data dasar + lintas tahun + isi satu tahun.
// Dipakai mesin lokal (Mode Preview dan Mode Uji Coba) dan database yang belum menjalankan
// migrasi-filter-tahun-saldo-awal.sql. Padanan di supabase/schema.sql: privat.lintas_tahun, privat.data_tahun, privat.ringkasan_kas.
import { POS, TITIP, JANGKAR_RONDA, mulaiTagih, wajibIpl, ringkasTahun, saldo, siapkan } from './logic.js?v=20261231-10';
import { tambahBulan } from './util.js?v=20261231-10';
import { akhirDari } from './lawas.js?v=20261231-10';

/** Tabel yang bertambah setiap tahun, jadi hanya dikirim untuk tahun yang dibuka. */
export const TABEL_TAHUN = ['ipl', 'transaksi', 'kewajiban', 'tutup_buku', 'absensi', 'ronda_malam', 'setoran'];
export const tahunBerjalan = (hariIni, settings) => Math.max(+hariIni.slice(0, 4), +settings.periode_mulai.slice(0, 4));

export function isiTahun(d, tahun) {
  const di = (...t) => t.some((x) => x && +x.slice(0, 4) === +tahun), kuitansi = new Set(d.ipl.filter((i) => di(i.bulan, i.tanggal_bayar)).map((i) => i.no_kuitansi)), tagihan = new Set(d.kewajiban.filter((k) => di(k.bulan)).map((k) => k.id)), malam = new Set(d.absensi.filter((a) => a.status_asal && di(a.tanggal)).map((a) => a.id));
  return { ok: true, bagi_siap: true, tahun: +tahun, ringkasan: ringkasTahun(siapkan({ ...d }), tahun), ipl: d.ipl.filter((i) => kuitansi.has(i.no_kuitansi)), transaksi: d.transaksi.filter((t) => di(t.tanggal) || tagihan.has(t.kewajiban_id) || malam.has(t.absensi_id)), kewajiban: d.kewajiban.filter((k) => di(k.bulan, k.tanggal)),
    tutup_buku: d.tutup_buku.filter((b) => di(b.bulan)), absensi: d.absensi.filter((a) => di(a.tanggal)), ronda_malam: d.ronda_malam?.filter((m) => di(m.tanggal)), setoran: d.setoran.filter((s) => di(s.tanggal_ronda, s.tanggal_terima)) };
}
function lintasTahun(d, hariIni) {
  const n = tahunBerjalan(hariIni, d.settings), awal = +d.settings.periode_mulai.slice(0, 4), penuh = siapkan({ ...d }), belum = {}, depan = {};
  const akhir = (...t) => Math.max(n, ...t.flat().filter(Boolean).map((x) => +x.slice(0, 4)));
  for (const w of d.warga) for (let b = mulaiTagih(penuh, w); b < `${n}-01`; b = tambahBulan(b, 1)) if (wajibIpl(penuh, w, b) && !penuh.peta.has(w.id + '|' + b)) (belum[w.id] ?? (belum[w.id] = [])).push(b);
  for (const i of d.ipl) if (!i.dibatalkan_pada && i.bulan > `${n}-12`) (depan[i.warga_id] ?? (depan[i.warga_id] = [])).push(i.bulan);
  for (const k in depan) depan[k].sort();
  return { tahun: n, saldo: Object.fromEntries(POS.map((k) => [k, saldo(penuh, k)])), belum, depan,
    titip: d.setoran.filter((s) => s.status === TITIP), bulan_tutup: d.tutup_buku.map((t) => t.bulan).sort(), absensi_terakhir: akhirDari(d.absensi.map((a) => a.tanggal).sort()) || null,
    daftar_tahun: { kas: [awal, akhir(d.transaksi.map((t) => t.tanggal), d.ipl.map((i) => i.tanggal_bayar), d.setoran.map((s) => s.tanggal_terima))], ipl: [awal, Math.max(n + 1, akhir(d.ipl.map((i) => i.bulan)))], ronda: [+JANGKAR_RONDA.slice(0, 4), akhir(d.absensi.map((a) => a.tanggal))] } };
}
/** Padanan public.get_portal_ringkas. */
export function ringkasPortal(d, hariIni) {
  if (!d?.ok) return d;
  const dasar = Object.fromEntries(Object.entries(d).filter(([k]) => !TABEL_TAHUN.includes(k)));
  return { ...dasar, lintas: lintasTahun(d, hariIni), isi: isiTahun(d, tahunBerjalan(hariIni, d.settings)) };
}
