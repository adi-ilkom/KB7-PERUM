// Aturan bisnis murni (tanpa DOM) — dipakai tampilan, PDF, Excel, dan mode demo.
import { rp, tambahBulan, tambahHari, selisihHari, hariKe, bulanDari, akhirBulan, kunciRumah, uraiRumah } from './util.js?v=20261227-12';

export const KANTONG = {
  kas: { nama: 'Kas Murni Blok C', ikon: 'landmark', warna: 'navy' },
  sampah: { nama: 'Titipan Sampah', ikon: 'trash-2', warna: 'hijau' },
  rukem: { nama: 'Titipan Rukem', ikon: 'heart-handshake', warna: 'emas' },
  ronda: { nama: 'Kas Khusus Ronda', ikon: 'shield', warna: 'biru' },
};
export const POS = Object.keys(KANTONG);
/** Regu maksimal A-Z. Jumlah yang dipakai mengikuti jadwal aktif (lihat daftarGrup). */
export const HURUF = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];
export const STATUS_RONDA = ['Hadir', 'Kompensasi', 'Sakit', 'Izin Kerja', 'Alfa'];
export const JANGKAR_RONDA = '2026-12-27';
/** Batas pengisian absensi oleh warga: Minggu jadwal itu, 00.00.00 s/d jam ini (padanan privat.jendela_absensi_warga). */
export const BATAS_WARGA = '09:00:00', INFO_WARGA = 'Pengisian warga dibuka setiap Minggu pukul 00.00–09.00 WIB';
export const jendelaWarga = (tanggal, hari, jam) => tanggal === hari && tanggal >= JANGKAR_RONDA && hariKe(tanggal) === 0 && jam <= BATAS_WARGA;
/** Tagihan dan tunggakan IPL tidak pernah dihitung sebelum bulan ini. */
export const BATAS_IPL = '2027-01';
export const TITIP = 'Titip di Ketua Ronda';
export const DITERIMA = 'Diterima Bendahara';
export const LABEL_PERAN = { master_admin: 'Admin', bendahara: 'Bendahara', rt: 'Ketua RT', pengurus: 'Pengurus', warga: 'Warga' };

// ---------- Hak akses pengurus ----------
// Tiga hal terpisah: tipe sistem (peran), jabatan (label bebas), dan izin (centang). Padanan di database:
// privat.wajib_izin (izin) dan privat.wajib (tipe) di supabase/schema.sql.
/** [kunci, label, keterangan, label pendek] */
export const IZIN = [
  ['warga', 'Kelola Data Warga', 'Tambah/ubah data warga, status rumah (aktif/kosong/pindah), dan impor Excel.', 'Data Warga'],
  ['keuangan_ipl', 'Kelola Keuangan & IPL', 'Catat pembayaran IPL, kas masuk, dan kas keluar.', 'Keuangan & IPL'],
  ['ronda_absen', 'Kelola Absensi Ronda', 'Mencatat kehadiran dan catatan jaga malam Minggu, serta menunda malam ronda. Tidak bisa mengacak jadwal.', 'Absensi Ronda'],
  ['pengumuman_dok', 'Kelola Pengumuman & Dokumentasi', 'Buat, ubah, dan hapus pengumuman warga serta dokumentasi kegiatan.', 'Pengumuman & Dokumentasi'],
];
/** Izin akun yang belum pernah diatur (padanan privat.izin_bawaan). */
export const IZIN_BAWAAN = { master_admin: IZIN.map(([k]) => k), bendahara: ['keuangan_ipl'], rt: ['warga', 'ronda_absen'] };
export const izinAkun = (a) => a.peran === 'master_admin' ? IZIN_BAWAAN.master_admin : a.permissions || IZIN_BAWAAN[a.peran] || [];
const ADMIN_SAJA = { tipe: [], kunci: 'Hanya Master Admin' };
/** Semua wewenang di portal. izin = salah satu harus dicentang; tipe = selain Admin hanya tipe akun ini. */
export const HAK = {
  warga: { label: 'Kelola data warga', ket: 'Tambah, ubah, status rumah, dan impor Excel', izin: ['warga'] },
  hp: { label: 'Melihat No. HP warga', izin: ['warga', 'keuangan_ipl'], kunci: 'Perlu izin Data Warga atau Keuangan & IPL' },
  keuangan: { label: 'Kelola keuangan dan IPL', ket: 'Pembayaran IPL, kas masuk, kas keluar, kewajiban rutin, dan penerimaan kompensasi ronda', izin: ['keuangan_ipl'] },
  absensi: { label: 'Mencatat absensi ronda', ket: 'Mengisi dan mengoreksi kehadiran kapan saja', izin: ['ronda_absen'] },
  tunda: { label: 'Menunda atau meliburkan malam ronda', ket: 'Seluruh regu setelahnya otomatis mundur 1 minggu', izin: ['ronda_absen'], selalu: ['rt'] },
  pengumuman: { label: 'Kelola pengumuman dan dokumentasi', ket: 'Agenda, pengumuman, dan video kegiatan', izin: ['pengumuman_dok'] },
  tutupBuku: { label: 'Tutup buku bulanan', izin: ['keuangan_ipl'], tipe: ['bendahara'], kunci: 'Hanya Master Admin dan akun bendahara utama' },
  anggota: { label: 'Mengubah anggota regu ronda', izin: ['ronda_absen'], tipe: ['rt'], kunci: 'Hanya Master Admin dan akun RT utama' },
  statusRonda: { label: 'Mengatur status Wajib/Bebas Ronda', izin: ['warga'], tipe: ['rt'], kunci: 'Hanya Master Admin dan akun RT utama' },
  tarif: { label: 'Mengubah rincian tarif IPL', tipe: ['rt'], kunci: 'Hanya Master Admin dan akun RT utama' },
  acak: { label: 'Membuat atau mengacak jadwal ronda', ...ADMIN_SAJA },
  hapusWarga: { label: 'Menghapus data warga', ...ADMIN_SAJA },
  bukaBuku: { label: 'Membuka kembali buku yang ditutup', ...ADMIN_SAJA },
  akun: { label: 'Mengelola akun pengurus dan PIN Warga', ...ADMIN_SAJA },
  kop: { label: 'Mengubah kop surat dan pengaturan', ...ADMIN_SAJA },
};
/** a = { peran, permissions } */
export const berhak = (a, hak) => { const h = HAK[hak]; return a.peran === 'master_admin' || !!h.selalu?.includes(a.peran) || ((!h.tipe || h.tipe.includes(a.peran)) && (!h.izin || h.izin.some((k) => izinAkun(a).includes(k)))); };
export const NAMA_KEWAJIBAN = { gaji: 'Gaji Petugas Keamanan', sampah: 'Setor Sampah Bulanan', rukem: 'Setor Rukem Bulanan' };

/** Cutoff warga baru: masuk tgl 1–15 -> bulan berikutnya; 16–31 -> dua bulan berikutnya. */
export const hitungMulaiIpl = (tanggal) => tambahBulan(bulanDari(tanggal), Number(tanggal.slice(8, 10)) <= 15 ? 1 : 2);

// ---------- Tautan Data Warga <-> Menu Ronda ----------
/** Peserta ronda: rumah Aktif yang tidak ditandai Bebas Ronda. */
export const pesertaRonda = (w) => w.status === 'Aktif' && w.wajib_ronda !== false;
/** Isi bawaan bila database (atau data preview lama) belum mengenal jadwal fleksibel. */
export function lengkapiRonda(db) {
  if (!db.jadwal?.length) db.jadwal = [{ mulai: JANGKAR_RONDA, jumlah_regu: 8, susunan: null }];
  for (const j of db.jadwal) j.libur ||= [];   // migrasi-tunda-ronda.sql
  for (const w of db.warga) w.wajib_ronda ??= true;
  db.ronda_malam ||= [];
  return db;
}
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
  for (const a of db.anggota) if (a.aktif && a.warga) { a.nama = a.warga.nama || a.nama; if (pesertaRonda(a.warga)) a.warga.grup_ronda = a.grup; }
  return db;
}
/** Bulan awal IPL yang berlaku: tidak pernah sebelum BATAS_IPL / awal pembukuan. */
export const jepitMulai = (bulan, db) => [bulan || BATAS_IPL, BATAS_IPL, db?.settings.periode_mulai || BATAS_IPL].sort().at(-1);

// ---------- Rincian (tarif) IPL ----------
// db.rincian_ipl berisi satu baris per bulan mulai berlaku. Tagihan tiap bulan memakai rincian yang
// berlaku pada bulan itu, jadi kenaikan iuran tidak pernah mengubah bulan-bulan sebelumnya.
// Aturan yang sama ada di privat.rincian_pada (supabase/schema.sql).
const KET_KAS = 'Dana operasional lingkungan, termasuk gaji petugas keamanan Rp1.400.000/bulan';
/** Isi bawaan bila database (atau data preview lama) belum mengenal rincian IPL. */
export function lengkapiIpl(db) {
  const s = db.settings;
  if (!db.rincian_ipl?.length) db.rincian_ipl = [{ berlaku_mulai: BATAS_IPL, updated_at: null, updated_by: '',
    pos: [['Iuran Rukun Kematian (Rukem)', s.ipl_rukem, '', 'rukem'], ['Pengelolaan Sampah', s.ipl_sampah, '', 'sampah'], ['Kas Murni Blok C', s.ipl_kas, KET_KAS, 'kas']].map(([nama, nominal, keterangan, kantong]) => ({ nama, nominal, keterangan, kantong })),
    catatan: 'Berdasarkan kesepakatan warga Perumahan Kutabumi 7 Astina Blok C. Dana Kas Murni digunakan untuk operasional lingkungan termasuk gaji petugas keamanan Rp1.400.000/bulan.' }];
  db.rincian_ipl.sort((a, b) => a.berlaku_mulai < b.berlaku_mulai ? -1 : 1);
  return db;
}
export const rincianPada = (db, bulan) => db.rincian_ipl.findLast((r) => r.berlaku_mulai <= bulan) || db.rincian_ipl[0];
export const totalPos = (pos) => pos.reduce((a, p) => a + p.nominal, 0);
/** Porsi tiap dana dan totalnya: { kas, sampah, rukem, total }. */
export function porsiPos(pos) {
  const h = { kas: 0, sampah: 0, rukem: 0, total: totalPos(pos) }; for (const p of pos) h[p.kantong] += p.nominal; return h;
}
export const tarifIpl = (db, bulan) => porsiPos(rincianPada(db, bulan).pos);
/** Jumlah tagihan untuk beberapa bulan, masing-masing dengan tarif bulannya sendiri. */
export function jumlahTarif(db, daftar) {
  const h = { kas: 0, sampah: 0, rukem: 0, total: 0 };
  for (const b of daftar) { const t = tarifIpl(db, b); for (const k in h) h[k] += t[k]; } return h;
}

// ---------- IPL ----------
/** Indeks pembayaran (warga|bulan) dibuat sekali per muatan data. */
export function siapkan(db) {
  db.peta = new Map(db.ipl.map((i) => [i.warga_id + '|' + i.bulan, i]));
  db.buku = null;
  return db;
}
export const iplDari = (db, w, bulan) => db.peta.get(w.id + '|' + bulan);
/** Lunas atau tidak, juga untuk bulan di tahun yang datanya belum dimuat (lihat db.lintas di data/store.js). */
export function sudahLunas(db, w, bulan) {
  if (iplDari(db, w, bulan)) return true; const th = +bulan.slice(0, 4);
  if (!db.lintas || db.ringkasan[th]) return false;
  return th < db.lintas.tahun ? !db.lintas.belum[w.id]?.includes(bulan) : !!db.lintas.depan[w.id]?.includes(bulan);
}
export const wajibIpl = (db, w, bulan) => w.status === 'Aktif' && bulan >= jepitMulai(w.mulai_ipl, db);
/** lunas | menunggak | belum (belum jatuh tempo) | netral (kosong / belum wajib) */
export function statusIpl(db, w, bulan, hariIni) {
  if (!wajibIpl(db, w, bulan)) return iplDari(db, w, bulan) ? 'lunas' : 'netral';
  if (sudahLunas(db, w, bulan)) return 'lunas';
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
// Dua bentuk db: lengkap (mesin lokal, Backup Excel) menghitung semuanya dari awal pembukuan; bertahun (portal)
// memakai saldo awal kiriman server di db.ringkasan[tahun] dan saldo terkini di db.lintas, lalu hanya
// menjumlahkan transaksi tahun itu. Saldo awal pembukuan (Pengaturan) selalu masuk tepat satu kali.
const arah = (e) => e.jenis === 'masuk' ? 1 : -1;
/** { tahun, kantong: { kas: { awal, masuk, keluar, akhir }, ... }, titipan_awal: { sampah, rukem } } */
export function ringkasTahun(db, tahun) {
  if (db.ringkasan) return db.ringkasan[+tahun] || (() => { throw new Error(`Data tahun ${tahun} belum dimuat.`); })();
  const th = String(tahun), kantong = Object.fromEntries(POS.map((k) => [k, { awal: db.settings['saldo_awal_' + k] || 0, masuk: 0, keluar: 0 }])), titipan_awal = { sampah: 0, rukem: 0 };
  for (const e of bukuBesar(db)) { const t = e.tanggal.slice(0, 4); for (const k in e.pos) if (t < th) kantong[k].awal += e.pos[k] * arah(e); else if (t === th) kantong[k][e.jenis] += e.pos[k]; }
  for (const k of POS) kantong[k].akhir = kantong[k].awal + kantong[k].masuk - kantong[k].keluar;
  for (const i of db.ipl) if (i.bulan < th + '-01') for (const k in titipan_awal) titipan_awal[k] += i[k];
  return { tahun: +tahun, kantong, titipan_awal };
}
/** Saldo kantong sampai akhir tanggal tertentu, atau saldo terkini dari seluruh catatan. */
export function saldo(db, kantong, sampai) {
  if (!sampai) { if (db.lintas) return db.lintas.saldo[kantong]; return bukuBesar(db).reduce((n, e) => n + (e.pos[kantong] || 0) * arah(e), db.settings['saldo_awal_' + kantong] || 0); }
  const th = sampai.slice(0, 4); let n = ringkasTahun(db, th).kantong[kantong].awal;
  for (const e of bukuBesar(db)) if (e.tanggal.slice(0, 4) === th && e.tanggal <= sampai) n += (e.pos[kantong] || 0) * arah(e);
  return n;
}
export function ringkasBulan(db, bulan) {
  const th = ringkasTahun(db, bulan.slice(0, 4)).kantong, r = Object.fromEntries(POS.map((k) => [k, { awal: th[k].awal, masuk: 0, keluar: 0 }]));
  for (const e of bukuBesar(db)) { const b = bulanDari(e.tanggal); if (b.slice(0, 4) !== bulan.slice(0, 4) || b > bulan) continue; for (const k in e.pos) if (b < bulan) r[k].awal += e.pos[k] * arah(e); else r[k][e.jenis] += e.pos[k]; }
  for (const k of POS) r[k].akhir = r[k].awal + r[k].masuk - r[k].keluar;
  return r;
}
/** Jumlah semua kantong (atau satu kantong) dari ringkasTahun().kantong atau ringkasBulan(). */
export const jumlahKas = (r, kantong) => Object.fromEntries(['awal', 'masuk', 'keluar', 'akhir'].map((x) => [x, (kantong ? [kantong] : POS).reduce((a, k) => a + r[k][x], 0)]));
/** Mutasi setahun seperti rekening koran: berurutan, tiap baris membawa jumlah dan saldo berjalan. */
export function mutasiTahun(db, tahun, kantong = '') {
  let n = jumlahKas(ringkasTahun(db, tahun).kantong, kantong).awal;
  return bukuBesar(db).filter((e) => e.tanggal.slice(0, 4) === String(tahun) && (!kantong || e.pos[kantong])).map((e) => { const nilai = kantong ? e.pos[kantong] : e.jumlah; n += nilai * arah(e); return { ...e, nilai, saldo: n }; });
}

// ---------- Kewajiban rutin & saldo aman ----------
export const totalGaji = (s) => s.jumlah_petugas * s.gaji_per_orang;
/** Titipan yang perlu disetor s/d bulan IPL: terkumpul dikurangi yang sudah disetor. */
export function hitungSetoran(db, jenis, bulan) {
  const th = bulan.slice(0, 4); let bulanIni = 0, semua = ringkasTahun(db, th).titipan_awal[jenis];
  for (const i of db.ipl) if (i.bulan <= bulan && i.bulan.slice(0, 4) === th) { semua += i[jenis]; if (i.bulan === bulan) bulanIni += i[jenis]; }
  const disetor = db.lintas ? db.lintas.disetor[jenis] : db.kewajiban.filter((k) => k.jenis === jenis).reduce((a, k) => a + k.total, 0);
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
  const target = terkumpul + (r.menunggak.length + r.belum.length) * tarifIpl(db, bulan).sampah;
  return { terkumpul, target, persen: target ? Math.round(terkumpul / target * 100) : 0, lunas: r.lunas.length, wajib: r.wajib, disetor: db.kewajiban.find((k) => k.jenis === 'sampah' && k.bulan === bulan) };
}
export const bulanTutup = (db) => db.lintas ? db.lintas.bulan_tutup : db.tutup_buku.map((t) => t.bulan).sort();
/** Bulan sebelum bulan terakhir yang ditutup ikut terkunci, karena mengubahnya menggeser saldo yang sudah ditutup. */
export const terkunci = (db, bulan) => bulan <= (bulanTutup(db).at(-1) || '');

// ---------- Ronda ----------
// Tiap jadwal yang diterapkan tersimpan di db.jadwal (urut tanggal mulai). Jadwal yang sudah
// diganti menyimpan `susunan` regunya, jadi malam ronda sebelum jadwal baru tidak ikut berubah.
// Satu jadwal berlaku satu putaran saja (jumlah_regu malam Minggu), atau sampai jadwal penggantinya mulai.
// Di luar itu tidak ada regu: jadwalPada dan grupPada mengembalikan null, tidak pernah diputar ulang.
// Malam yang ditunda dicatat di `libur` pada jadwalnya: malam itu tanpa regu, dan setiap malam setelahnya mundur
// 7 hari. Tanggal regu selalu dihitung dari sini, jadi menghapus catatannya mengembalikan jadwal persis semula.
// Aturan yang sama ada di privat.jadwal_pada dan public.grup_ronda_pada (supabase/schema.sql).
export const jadwalAktif = (db) => db.jadwal.at(-1);
/** Malam Minggu terakhir dari satu jadwal. */
export function akhirJadwal(db, j) {
  const akhir = tambahHari(j.mulai, (j.jumlah_regu + j.libur.length - 1) * 7), ganti = db.jadwal.find((x) => x.mulai > j.mulai);
  return ganti && ganti.mulai <= akhir ? tambahHari(ganti.mulai, -7) : akhir;
}
export function jadwalPada(db, tanggal) { const j = db.jadwal.findLast((x) => x.mulai <= tanggal); return j && tanggal <= akhirJadwal(db, j) ? j : null; }
/** Catatan penundaan satu malam: { tanggal, alasan, keterangan, oleh, pada, jadwal_ikut }, atau null. */
export const liburPada = (db, tanggal) => jadwalPada(db, tanggal)?.libur.find((l) => l.tanggal === tanggal) || null;
export function grupPada(db, tanggal) {
  const j = jadwalPada(db, tanggal); if (!j || j.libur.some((l) => l.tanggal === tanggal)) return null;
  return HURUF[Math.floor(selisihHari(tanggal, j.mulai) / 7) - j.libur.filter((l) => l.tanggal < tanggal).length];
}
/** Semua malam Minggu satu jadwal, termasuk yang ditiadakan (grup null). */
export const malamJadwal = (db, j) => jadwalRonda(db, j.mulai, selisihHari(akhirJadwal(db, j), j.mulai) / 7 + 1);
/** Malam bertugas pertama pada atau setelah satu tanggal Minggu: { tanggal, grup }, atau null bila belum ada jadwalnya. */
export function malamBerikut(db, dari) {
  for (let t = dari < db.jadwal[0].mulai ? db.jadwal[0].mulai : dari, z = akhirJadwal(db, jadwalAktif(db)); t <= z; t = tambahHari(t, 7)) { const grup = grupPada(db, t); if (grup) return { tanggal: t, grup }; }
  return null;
}

// ---------- Penundaan / peliburan malam ronda ----------
// Aturan yang sama ada di public.tunda_ronda dan public.batal_tunda_ronda (supabase/schema.sql).
export const ALASAN_LIBUR = ['Kerja Bakti Warga', 'Hajatan Warga', 'Cuaca / Hujan Deras', 'Kegiatan Lingkungan / Hari Besar', 'Lainnya'];
export const MAKS_KET_LIBUR = 150;
/** 'Hajatan Warga (pernikahan di Blok C2)', atau keterangannya saja untuk alasan Lainnya. */
export const sebabLibur = (l) => l.alasan === 'Lainnya' ? l.keterangan : l.alasan + (l.keterangan ? ` (${l.keterangan})` : '');
/** Regu yang seharusnya bertugas pada malam yang ditiadakan, beserta tanggal penggantinya. */
export function penggantiLibur(db, tanggal) { const j = jadwalPada(db, tanggal), m = malamBerikut(db, tanggal); return m && jadwalPada(db, m.tanggal) === j ? m : null; }
/** Malam yang boleh ditunda sekarang: malam bertugas terdekat yang absensinya belum diisi. absen = tanggal absensi terakhir. */
export function malamTunda(db, hariIni, absen) { let m = malamBerikut(db, mingguTerdekat(hariIni)); while (m && absen >= m.tanggal) m = malamBerikut(db, tambahHari(m.tanggal, 7)); return m; }
/** Jadwal berikutnya yang ikut mundur karena jadwal j bertambah satu minggu dan menyentuhnya. */
export function jadwalIkut(db, j) {
  const h = []; let akhir = tambahHari(j.mulai, (j.jumlah_regu + j.libur.length + 1) * 7);
  for (const x of db.jadwal) if (x.mulai > j.mulai) { if (x.mulai >= akhir) break; h.push(x); akhir = tambahHari(x.mulai, (x.jumlah_regu + x.libur.length + 1) * 7); }
  return h;
}
export const daftarGrup = (db) => HURUF.slice(0, jadwalAktif(db).jumlah_regu);
export function mingguTerdekat(hariIni) {
  const t = tambahHari(hariIni, (7 - hariKe(hariIni)) % 7);
  return t < JANGKAR_RONDA ? JANGKAR_RONDA : t;
}
/**
 * Tahap satu malam ronda menurut tanggal dan jam WIB ('HH:MM:SS'): mendatang | ronda (00.00–03.59) | menunggu (04.00–08.59) | selesai.
 * Hari itu juga selesai begitu absensinya terisi, atau tepat pukul 09.00 walaupun belum diisi.
 */
export const tahapRonda = (tanggal, hari, jam, terisi) => tanggal > hari ? 'mendatang' : tanggal < hari || terisi || jam >= '09:00' ? 'selesai' : jam < '04:00' ? 'ronda' : 'menunggu';
export const jadwalRonda = (db, mulai, n) => Array.from({ length: n }, (_, i) => { const tanggal = tambahHari(mulai, i * 7); return { tanggal, grup: grupPada(db, tanggal) }; });
const urutRegu = (a, b) => b.is_ketua - a.is_ketua || a.urutan - b.urutan || a.nama.localeCompare(b.nama);
/** Semua yang tercatat di satu regu, termasuk yang sedang Bebas Ronda atau rumahnya Kosong/Pindah. */
export const catatanGrup = (db, grup) => db.anggota.filter((a) => a.grup === grup && a.aktif).sort(urutRegu);
export const ikutRonda = (a) => !a.warga || pesertaRonda(a.warga);
/** Anggota yang benar-benar dijadwalkan. */
export const anggotaGrup = (db, grup) => catatanGrup(db, grup).filter(ikutRonda);
/** Regu yang bertugas pada satu malam, menurut jadwal yang berlaku saat itu. */
export function anggotaPada(db, tanggal) {
  const jadwal = jadwalPada(db, tanggal), grup = grupPada(db, tanggal); if (!jadwal) return [];
  const { susunan } = jadwal;
  if (!susunan) return anggotaGrup(db, grup);
  const punya = new Map(db.anggota.map((a) => [a.id, a]));
  return susunan.filter((s) => s.grup === grup && punya.has(s.id)).map((s) => ({ ...punya.get(s.id), grup, is_ketua: s.ketua, urutan: s.urutan })).sort(urutRegu);
}
/** Petugas satu malam: absensi tersimpan + anggota regu bertugas yang belum diabsen. */
export function petugasMalam(db, tanggal) {
  const absen = db.absensi.filter((a) => a.tanggal === tanggal), regu = anggotaPada(db, tanggal);
  const ada = new Set(absen.map((a) => a.anggota_id));
  const urut = new Map([...db.anggota.map((a) => [a.id, jadwalPada(db, tanggal)?.susunan ? { ...a, is_ketua: false } : a]), ...regu.map((a) => [a.id, a])]);
  return [...absen.map((a) => ({ anggota_id: a.anggota_id, nama: a.nama, status: a.status, catatan: a.catatan, nominal: a.nominal_kompensasi, absensi_id: a.id })),
    ...regu.filter((a) => !ada.has(a.id)).map((a) => ({ anggota_id: a.id, nama: a.nama, status: '', catatan: '' }))]
    .map((p) => ({ ...p, ketua: !!urut.get(p.anggota_id)?.is_ketua, warga: urut.get(p.anggota_id)?.warga || null, urutan: urut.get(p.anggota_id)?.urutan ?? 99, setoran: db.setoran.find((s) => s.absensi_id === p.absensi_id) }))
    .map((p) => ({ ...p, nominal: p.nominal || p.setoran?.nominal || 0 }))
    .sort((a, b) => b.ketua - a.ketua || a.urutan - b.urutan);
}
export const malamRonda = (db, tanggal) => db.ronda_malam.find((m) => m.tanggal === tanggal) || { tanggal, catatan_umum: '', diisi_oleh: '', diisi_pada: null };
/** Rekap satu malam. Nominal memakai salinan yang tersimpan; tarif terbaru hanya untuk yang belum tersimpan. */
export function rekapMalam(db, petugas) {
  const jumlah = Object.fromEntries(STATUS_RONDA.map((s) => [s, petugas.filter((p) => p.status === s).length])), kompensasi = petugas.filter((p) => p.status === 'Kompensasi').map((p) => ({ ...p, nominal: p.nominal || db.settings.kompensasi_ronda }));
  const total = kompensasi.reduce((a, p) => a + p.nominal, 0), sama = new Set(kompensasi.map((p) => p.nominal)).size < 2, tarif = kompensasi[0]?.nominal ?? db.settings.kompensasi_ronda;
  return { jumlah, belum: petugas.filter((p) => !p.status).length, kompensasi, total, rumus: sama ? `${kompensasi.length} × ${rp(tarif)}` : `${kompensasi.length} warga`, diterima: kompensasi.reduce((a, p) => a + (p.setoran?.status === DITERIMA ? p.nominal : 0), 0) };
}
/**
 * Rekap satu tahun per orang, apa pun regunya: susunan regu diacak tiap periode, jadi tidak dipakai di sini.
 * Jatah (total) = semua absensi yang tercatat. Urutan: punya jatah, % hadir, jumlah hadir, alfa paling sedikit, abjad.
 * Yang % hadir, jumlah hadir, dan alfanya sama persis berbagi peringkat (1, 1, 3); tanpa jatah peringkatnya null.
 */
export function rekapRonda(db, tahun) {
  const kosong = () => ({ total: 0, ...Object.fromEntries(STATUS_RONDA.map((s) => [s, 0])) }), absen = db.absensi.filter((a) => a.tanggal.startsWith(tahun)), semua = kosong();
  const bulan = Array.from({ length: 12 }, () => ({ ...kosong(), malam: new Set() })), punya = new Map(db.anggota.map((a) => [a.id, a])), orang = new Map();
  const tambah = (id, a) => orang.set(id, { nama: a.nama, warga: a.warga || null, ...kosong() });
  for (const a of db.anggota) if (a.aktif && ikutRonda(a)) tambah(a.id, a);
  for (const a of absen) {
    if (!orang.has(a.anggota_id)) tambah(a.anggota_id, punya.get(a.anggota_id) || a);
    const b = bulan[a.tanggal.slice(5, 7) - 1]; b.malam.add(a.tanggal);
    for (const r of [semua, b, orang.get(a.anggota_id)]) { r.total++; r[a.status]++; }
  }
  const daftar = [...orang.values()], jatahMaks = Math.max(0, ...daftar.map((o) => o.total)), rasio = (o) => o.total ? o.Hadir / o.total : -1;
  daftar.sort((a, b) => rasio(b) - rasio(a) || b.Hadir - a.Hadir || a.Alfa - b.Alfa || a.nama.localeCompare(b.nama, 'id'));
  daftar.forEach((o, i) => {
    const s = daftar[i - 1]; o.lencana = lencanaRonda(o, jatahMaks);
    o.peringkat = !o.total ? null : s && rasio(s) === rasio(o) && s.Hadir === o.Hadir && s.Alfa === o.Alfa ? s.peringkat : i + 1;
  });
  return { ...semua, bulan: bulan.map((b) => ({ ...b, malam: b.malam.size })), malam: new Set(absen.map((a) => a.tanggal)).size, orang: daftar, papan: daftar.filter((o) => o.peringkat && o.peringkat <= 3 && o.Hadir) };
}
/** Hanya lencana positif. Hadir 1 dari 1 belum Teladan bila sudah ada warga yang jatahnya 2 atau lebih. */
function lencanaRonda(o, jatahMaks) {
  if (!o.total || o.Alfa || o.Hadir / o.total < .8) return '';
  return o.Hadir === o.total && (o.Hadir >= 2 || jatahMaks === 1) ? 'Teladan' : 'Rajin';
}
export const SYARAT_LENCANA = [['Teladan', 'hadir 100% tanpa Alfa, minimal 2 kali hadir (atau 1 kali bila jatah terbanyak tahun itu masih 1).'], ['Rajin', 'hadir minimal 80% tanpa Alfa.']];
export const KET_JATAH = 'Jatah = semua jadwal ronda yang tercatat: Hadir + Kompensasi + Sakit + Izin Kerja + Alfa. % Hadir = Hadir dibagi Jatah.';
export const persen = (r) => r.total ? Math.round(r.Hadir / r.total * 100) : null;
export { akhirBulan };
