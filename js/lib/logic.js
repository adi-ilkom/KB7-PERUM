// Aturan bisnis murni (tanpa DOM) — dipakai tampilan, PDF, Excel, dan mode demo.
import { tambahBulan, tambahHari, selisihHari, hariKe, bulanDari, akhirBulan, kunciRumah, uraiRumah } from './util.js';

export const KANTONG = {
  kas: { nama: 'Kas Murni Blok C', ikon: 'landmark', warna: 'navy' },
  sampah: { nama: 'Titipan Sampah', ikon: 'trash-2', warna: 'hijau' },
  rukem: { nama: 'Titipan Rukem', ikon: 'heart-handshake', warna: 'emas' },
  ronda: { nama: 'Kas Khusus Ronda', ikon: 'shield', warna: 'biru' },
};
export const POS = Object.keys(KANTONG);
export const GRUP = [...'ABCDEFGH'];
export const STATUS_RONDA = ['Hadir', 'Kompensasi', 'Sakit', 'Izin Kerja', 'Alfa'];
export const JANGKAR_RONDA = '2026-12-27';
/** Tagihan dan tunggakan IPL tidak pernah dihitung sebelum bulan ini. */
export const BATAS_IPL = '2027-01';
export const TITIP = 'Titip di Ketua Ronda';
export const DITERIMA = 'Diterima Bendahara';
export const LABEL_PERAN = { master_admin: 'Admin', bendahara: 'Bendahara', rt: 'RT', warga: 'Warga' };
export const NAMA_KEWAJIBAN = { gaji: 'Gaji Petugas Keamanan', sampah: 'Setor Sampah Bulanan', rukem: 'Setor Rukem Bulanan' };

/** Cutoff warga baru: masuk tgl 1–15 -> bulan berikutnya; 16–31 -> dua bulan berikutnya. */
export const hitungMulaiIpl = (tanggal) => tambahBulan(bulanDari(tanggal), Number(tanggal.slice(8, 10)) <= 15 ? 1 : 2);

// ---------- Tautan Data Warga <-> Menu Ronda ----------
const rapiNama = (s) => s.trim().toLowerCase().replace(/\s+/g, ' ');
/** Cocok bila namanya sama, atau nama anggota memuat nomor rumahnya ('Contoh C2/16'). */
function samaOrang(w, a) {
  if (rapiNama(w.nama) === rapiNama(a.nama)) return true;
  const m = a.nama.trim().match(/^(.*\S)\s+(\S+)$/);
  return !!m && !!uraiRumah(m[2]) && kunciRumah(m[2]) === kunciRumah(w.no_rumah) && rapiNama(m[1]) === rapiNama(w.nama);
}
/**
 * Menu Ronda adalah satu-satunya sumber group. Fungsi ini mengisi w.grup_ronda dari regu
 * dan a.warga dari Data Warga: lewat warga_id, atau lewat nama untuk data lama yang belum
 * tertaut (hanya bila pasangannya tunggal; aturan sama dengan privat.tautkan_ronda).
 */
export function tautkanRonda(db) {
  const rumah = new Map(db.warga.map((w) => [w.id, w])), tertaut = new Set(db.anggota.map((a) => a.warga_id).filter(Boolean));
  for (const w of db.warga) w.grup_ronda = null;
  for (const a of db.anggota) a.warga = rumah.get(a.warga_id) || null;
  const lepas = db.anggota.filter((a) => a.aktif && !a.warga_id), bebas = db.warga.filter((w) => w.status === 'Aktif' && !tertaut.has(w.id));
  for (const a of lepas) { const c = bebas.filter((w) => samaOrang(w, a)); if (c.length === 1 && lepas.filter((x) => samaOrang(c[0], x)).length === 1) a.warga = c[0]; }
  for (const a of db.anggota) if (a.aktif && a.warga) a.warga.grup_ronda = a.grup;
  return db;
}
/** Bulan awal IPL yang berlaku: tidak pernah sebelum BATAS_IPL / awal pembukuan. */
export const jepitMulai = (bulan, db) => [bulan || BATAS_IPL, BATAS_IPL, db?.settings.periode_mulai || BATAS_IPL].sort().at(-1);

// ---------- IPL ----------
/** Indeks pembayaran (warga|bulan) dibuat sekali per muatan data. */
export function siapkan(db) {
  db.peta = new Map(db.ipl.map((i) => [i.warga_id + '|' + i.bulan, i]));
  db.buku = null;
  return db;
}
export const iplDari = (db, w, bulan) => db.peta.get(w.id + '|' + bulan);
export const wajibIpl = (db, w, bulan) => w.status === 'Aktif' && bulan >= jepitMulai(w.mulai_ipl, db);
/** lunas | menunggak | belum (belum jatuh tempo) | netral (kosong / belum wajib) */
export function statusIpl(db, w, bulan, hariIni) {
  if (iplDari(db, w, bulan)) return 'lunas';
  if (!wajibIpl(db, w, bulan)) return 'netral';
  const kini = bulanDari(hariIni);
  if (bulan < kini) return 'menunggak';
  if (bulan === kini && Number(hariIni.slice(8, 10)) > db.settings.tgl_jatuh_tempo) return 'menunggak';
  return 'belum';
}
export function tunggakan(db, w, hariIni) {
  const hasil = [];
  for (let b = jepitMulai(w.mulai_ipl, db); b <= bulanDari(hariIni); b = tambahBulan(b, 1)) if (statusIpl(db, w, b, hariIni) === 'menunggak') hasil.push(b);
  return hasil;
}
export function rekapIpl(db, bulan, hariIni) {
  const r = { lunas: [], menunggak: [], belum: [], netral: [] };
  for (const w of db.warga) r[statusIpl(db, w, bulan, hariIni)].push(w);
  return { ...r, wajib: r.lunas.length + r.menunggak.length + r.belum.length };
}

// ---------- Buku besar: gabungan IPL + transaksi + kompensasi ronda ----------
export function bukuBesar(db) {
  if (db.buku) return db.buku;
  const kuitansi = new Map();
  for (const i of db.ipl) {
    let g = kuitansi.get(i.no_kuitansi);
    if (!g) kuitansi.set(i.no_kuitansi, g = { id: i.no_kuitansi, sumber: 'ipl', tanggal: i.tanggal_bayar, jenis: 'masuk', kategori: 'IPL', no_rumah: i.no_rumah, nama: i.nama, bulan: [], pos: { kas: 0, sampah: 0, rukem: 0 }, jumlah: 0, oleh: i.dicatat_oleh });
    g.bulan.push(i.bulan); g.jumlah += i.nominal;
    for (const k of ['kas', 'sampah', 'rukem']) g.pos[k] += i[k];
  }
  const daftar = [...kuitansi.values()];
  for (const t of db.transaksi) daftar.push({ id: t.id, sumber: t.kewajiban_id ? 'kewajiban' : 'manual', tanggal: t.tanggal, jenis: t.jenis, kategori: t.kategori, ket: t.keterangan, pos: { [t.kantong]: t.jumlah }, jumlah: t.jumlah, oleh: t.dicatat_oleh, asli: t });
  for (const s of db.setoran) if (s.status === DITERIMA) daftar.push({ id: s.id, sumber: 'kompensasi', tanggal: s.tanggal_terima, jenis: 'masuk', kategori: 'Kompensasi Ronda', ket: `Kompensasi ronda ${s.nama} (Group ${s.grup})`, pos: { ronda: s.nominal }, jumlah: s.nominal, oleh: s.diterima_oleh });
  return db.buku = daftar.sort((a, b) => a.tanggal < b.tanggal ? -1 : a.tanggal > b.tanggal ? 1 : 0);
}
/** Saldo kantong sampai akhir tanggal tertentu (atau seluruhnya). */
export function saldo(db, kantong, sampai) {
  let n = db.settings['saldo_awal_' + kantong] || 0;
  for (const e of bukuBesar(db)) if (!sampai || e.tanggal <= sampai) n += (e.pos[kantong] || 0) * (e.jenis === 'masuk' ? 1 : -1);
  return n;
}
export function ringkasBulan(db, bulan) {
  const r = {};
  for (const k of POS) {
    const awal = saldo(db, k, tambahHari(bulan + '-01', -1)); let masuk = 0, keluar = 0;
    for (const e of bukuBesar(db)) if (bulanDari(e.tanggal) === bulan) { if (e.jenis === 'masuk') masuk += e.pos[k] || 0; else keluar += e.pos[k] || 0; }
    r[k] = { awal, masuk, keluar, akhir: awal + masuk - keluar };
  }
  return r;
}

// ---------- Kewajiban rutin & saldo aman ----------
export const totalGaji = (s) => s.jumlah_petugas * s.gaji_per_orang;
/** Titipan yang perlu disetor s/d bulan IPL: terkumpul dikurangi yang sudah disetor. */
export function hitungSetoran(db, jenis, bulan) {
  let bulanIni = 0, semua = 0;
  for (const i of db.ipl) if (i.bulan <= bulan) { semua += i[jenis]; if (i.bulan === bulan) bulanIni += i[jenis]; }
  const disetor = db.kewajiban.filter((k) => k.jenis === jenis).reduce((a, k) => a + k.total, 0);
  const total = Math.max(0, semua - disetor);
  return { total, bulanIni, susulan: total - bulanIni };
}
export const kewajibanBulan = (db, bulan) => ['gaji', 'sampah', 'rukem'].map((jenis) => {
  const bayar = db.kewajiban.find((k) => k.jenis === jenis && k.bulan === bulan);
  const hitung = jenis === 'gaji' ? { total: totalGaji(db.settings) } : hitungSetoran(db, jenis, bulan);
  return { jenis, nama: NAMA_KEWAJIBAN[jenis], kantong: jenis === 'gaji' ? 'kas' : jenis, bayar, hitung, nominal: bayar ? bayar.total : hitung.total };
});
export function saldoAman(db, hariIni) {
  const kotor = saldo(db, 'kas'), bulan = bulanDari(hariIni);
  const cadangan = bulan >= db.settings.periode_mulai && !db.kewajiban.some((k) => k.jenis === 'gaji' && k.bulan === bulan) ? totalGaji(db.settings) : 0;
  return { kotor, cadangan, aman: kotor - cadangan };
}
export function targetSampah(db, bulan, hariIni) {
  const r = rekapIpl(db, bulan, hariIni);
  const terkumpul = db.ipl.filter((i) => i.bulan === bulan).reduce((a, i) => a + i.sampah, 0);
  const target = terkumpul + (r.menunggak.length + r.belum.length) * db.settings.ipl_sampah;
  return { terkumpul, target, persen: target ? Math.round(terkumpul / target * 100) : 0, lunas: r.lunas.length, wajib: r.wajib, disetor: db.kewajiban.find((k) => k.jenis === 'sampah' && k.bulan === bulan) };
}
export const terkunci = (db, bulan) => db.tutup_buku.some((t) => t.bulan === bulan);

// ---------- Ronda ----------
export const grupPada = (tanggal) => GRUP[((Math.floor(selisihHari(tanggal, JANGKAR_RONDA) / 7) % 8) + 8) % 8];
export function mingguTerdekat(hariIni) {
  const t = tambahHari(hariIni, (7 - hariKe(hariIni)) % 7);
  return t < JANGKAR_RONDA ? JANGKAR_RONDA : t;
}
export const jadwalRonda = (mulai, n) => Array.from({ length: n }, (_, i) => { const tanggal = tambahHari(mulai, i * 7); return { tanggal, grup: grupPada(tanggal), minggu: ((selisihHari(tanggal, JANGKAR_RONDA) / 7) % 8 + 8) % 8 + 1 }; });
export const anggotaGrup = (db, grup) => db.anggota.filter((a) => a.grup === grup && a.aktif).sort((a, b) => b.is_ketua - a.is_ketua || a.urutan - b.urutan || a.nama.localeCompare(b.nama));
/** Petugas satu malam: absensi tersimpan + anggota group aktif yang belum diabsen. */
export function petugasMalam(db, tanggal) {
  const absen = db.absensi.filter((a) => a.tanggal === tanggal);
  const ada = new Set(absen.map((a) => a.anggota_id));
  const urut = new Map(db.anggota.map((a) => [a.id, a]));
  return [...absen.map((a) => ({ anggota_id: a.anggota_id, nama: a.nama, status: a.status, catatan: a.catatan, absensi_id: a.id })),
    ...anggotaGrup(db, grupPada(tanggal)).filter((a) => !ada.has(a.id)).map((a) => ({ anggota_id: a.id, nama: a.nama, status: '', catatan: '' }))]
    .map((p) => ({ ...p, ketua: !!urut.get(p.anggota_id)?.is_ketua, warga: urut.get(p.anggota_id)?.warga || null, urutan: urut.get(p.anggota_id)?.urutan ?? 99, setoran: db.setoran.find((s) => s.absensi_id === p.absensi_id) }))
    .sort((a, b) => b.ketua - a.ketua || a.urutan - b.urutan);
}
export function rekapRonda(db, tahun) {
  const kosong = () => ({ total: 0, ...Object.fromEntries(STATUS_RONDA.map((s) => [s, 0])) });
  const grup = Object.fromEntries(GRUP.map((g) => [g, kosong()])); const orang = new Map();
  for (const a of db.anggota) if (a.aktif) orang.set(a.id, { nama: a.nama, grup: a.grup, ketua: a.is_ketua, urutan: a.urutan, warga: a.warga, ...kosong() });
  for (const a of db.absensi) {
    if (!a.tanggal.startsWith(tahun)) continue;
    if (!orang.has(a.anggota_id)) orang.set(a.anggota_id, { nama: a.nama, grup: a.grup, urutan: 99, ...kosong() });
    for (const r of [grup[a.grup], orang.get(a.anggota_id)]) { r.total++; r[a.status]++; }
  }
  return { grup, orang: [...orang.values()].sort((a, b) => a.grup.localeCompare(b.grup) || !!b.ketua - !!a.ketua || a.urutan - b.urutan) };
}
export const persen = (r) => r.total ? Math.round(r.Hadir / r.total * 100) : null;
export { akhirBulan };
