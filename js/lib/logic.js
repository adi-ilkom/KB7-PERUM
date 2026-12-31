// Aturan bisnis murni (tanpa DOM) — dipakai tampilan, PDF, Excel, dan mode demo.
import { rp, tgl, hariIniWIB, alamatNama, rangkumBulan, tambahBulan, tambahHari, selisihHari, hariKe, bulanDari, akhirBulan, kunciRumah, uraiRumah, HARI, dua, urutRumah, namaBulan, bulanPendek } from './util.js?v=20261231-11';
import { akhirDari, cariAkhir } from './lawas.js?v=20261231-11';

/** Dua dana yang tidak pernah dijumlahkan. Catatan lama berkantong sampah/rukem ikut Kas Blok C (lihat danaDari). */
export const KANTONG = {
  kas: { nama: 'Kas Blok C', ikon: 'landmark', warna: 'navy' },
  ronda: { nama: 'Kas Ronda', ikon: 'shield', warna: 'biru' },
};
export const POS = Object.keys(KANTONG);
/** Regu maksimal A-Z. Jumlah yang dipakai mengikuti jadwal aktif (lihat daftarGrup). */
export const HURUF = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];
export const STATUS_RONDA = ['Hadir', 'Kompensasi', 'Sakit', 'Izin Kerja', 'Alfa'];
export const JANGKAR_RONDA = '2026-12-27';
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
  ['ipl_tidak_wajib', 'Kelola Tidak Wajib IPL', 'Menandai bulan yang tidak wajib IPL (kotak kuning) beserta keterangannya, dan membatalkannya. Tidak menyentuh uang.', 'Tidak Wajib IPL'],
  ['kas_ronda', 'Kas Ronda & Kompensasi', 'Konfirmasi setoran ronda, catat atau batalkan Kompensasi Susulan, dan kelola transaksi Kas Ronda. Tidak membuka Kas Blok C maupun IPL.', 'Kas Ronda & Kompensasi'],
  ['ronda_absen', 'Kelola Absensi Ronda', 'Mencatat kehadiran dan catatan jaga malam, serta menunda malam ronda. Tidak bisa mengacak jadwal.', 'Absensi Ronda'],
  ['pengumuman_dok', 'Kelola Pengumuman & Dokumentasi', 'Buat, ubah, dan hapus pengumuman warga serta dokumentasi kegiatan.', 'Pengumuman & Dokumentasi'],
];
/** Izin akun yang belum pernah diatur (padanan privat.izin_bawaan). */
export const IZIN_BAWAAN = { master_admin: IZIN.map(([k]) => k), bendahara: ['keuangan_ipl', 'ipl_tidak_wajib', 'kas_ronda'], rt: ['warga', 'kas_ronda', 'ronda_absen'] };
export const izinAkun = (a) => a.peran === 'master_admin' ? IZIN_BAWAAN.master_admin : a.permissions || IZIN_BAWAAN[a.peran] || [];
const ADMIN_SAJA = { tipe: [], kunci: 'Hanya Master Admin' };
/** Semua wewenang di portal. izin = salah satu harus dicentang; tipe = selain Admin hanya tipe akun ini. */
export const HAK = {
  warga: { label: 'Kelola data warga', ket: 'Tambah, ubah, status rumah, dan impor Excel', izin: ['warga'] },
  hp: { label: 'Melihat No. HP warga', izin: ['warga', 'keuangan_ipl'], kunci: 'Perlu izin Data Warga atau Keuangan & IPL' },
  keuangan: { label: 'Kelola keuangan dan IPL', ket: 'Pembayaran IPL, Kas Blok C, dan tagihan rutin', izin: ['keuangan_ipl'] },
  tidakWajibIpl: { label: 'Menandai bulan Tidak Wajib IPL', ket: 'Menambah, mengubah keterangan, dan membatalkan kotak kuning di tabel IPL', izin: ['ipl_tidak_wajib'], kunci: 'Izin Kelola Tidak Wajib IPL tidak dicentang' },
  kasRonda: { label: 'Kelola Kas Ronda dan kompensasi', ket: 'Konfirmasi setoran, kompensasi susulan, dan transaksi Kas Ronda', izin: ['kas_ronda'], kunci: 'Izin Kas Ronda & Kompensasi tidak dicentang' },
  absensi: { label: 'Mencatat absensi ronda', ket: 'Mengisi dan mengoreksi kehadiran kapan saja', izin: ['ronda_absen'] },
  tunda: { label: 'Menunda atau meliburkan malam ronda', ket: 'Seluruh regu setelahnya otomatis mundur ke jadwal ronda berikutnya', izin: ['ronda_absen'], selalu: ['rt'] },
  pengumuman: { label: 'Kelola pengumuman dan dokumentasi', ket: 'Agenda, pengumuman, dan video kegiatan', izin: ['pengumuman_dok'] },
  tutupBuku: { label: 'Tutup buku bulanan', izin: ['keuangan_ipl'], tipe: ['bendahara'], kunci: 'Hanya Master Admin dan akun bendahara utama' },
  anggota: { label: 'Mengubah anggota regu ronda', izin: ['ronda_absen'], tipe: ['rt'], kunci: 'Hanya Master Admin dan akun RT utama' },
  statusRonda: { label: 'Mengatur status Wajib/Bebas Ronda', izin: ['warga'], tipe: ['rt'], kunci: 'Hanya Master Admin dan akun RT utama' },
  tarif: { label: 'Mengubah rincian tarif IPL', tipe: ['rt'], kunci: 'Hanya Master Admin dan akun RT utama' },
  acak: { label: 'Membuat atau mengacak jadwal ronda', ...ADMIN_SAJA },
  aturRonda: { label: 'Mengatur pola hari dan jam ronda', tipe: ['rt'], kunci: 'Hanya Master Admin dan akun RT utama' },
  statusAktifRonda: { label: 'Mengaktifkan atau menonaktifkan ronda', ...ADMIN_SAJA },
  /** Untuk RT juga perlu sakelar settings.hapus_warga_rt (lihat bolehHapusWarga di data/store.js). */
  hapusWarga: { label: 'Menghapus data warga', izin: ['warga'], tipe: ['rt'], kunci: 'Hanya Master Admin, dan akun RT utama selama sakelarnya aktif' },
  bukaBuku: { label: 'Membuka kembali buku yang ditutup', ...ADMIN_SAJA },
  akun: { label: 'Mengelola akun pengurus dan PIN Warga', ...ADMIN_SAJA },
  kop: { label: 'Mengubah kop surat dan pengaturan', ...ADMIN_SAJA },
};
/** a = { peran, permissions } */
export const berhak = (a, hak) => { const h = HAK[hak]; return a.peran === 'master_admin' || !!h.selalu?.includes(a.peran) || ((!h.tipe || h.tipe.includes(a.peran)) && (!h.izin || h.izin.some((k) => izinAkun(a).includes(k)))); };
/** Tagihan rutin bulanan. slug dipakai di alamat halaman (#/keuangan/keamanan). */
export const TAGIHAN = { gaji: { nama: 'Keamanan', slug: 'keamanan', ikon: 'shield-check' }, sampah: { nama: 'Sampah', slug: 'sampah', ikon: 'trash-2' }, rukem: { nama: 'Rukem', slug: 'rukem', ikon: 'heart-handshake' } };
export const JENIS_TAGIHAN = Object.keys(TAGIHAN);
/** Uang sampai tanggal ini sudah termasuk Saldo Bersih, jadi catatan baru dimulai sehari sesudahnya (padanan privat.cek_tanggal). */
export const tanggalSaldoBersih = (db) => db.settings.tanggal_saldo_awal || '2026-12-31';
export const awalCatat = (db) => tambahHari(tanggalSaldoBersih(db), 1);
/** Label saldo pembuka satu bulan. Bulan pertama dibuka dengan Saldo Bersih, bukan pindahan bulan sebelumnya. Dipakai layar, PDF, dan Excel. */
export const labelSaldoAwal = (db, bulan) => bulan === db.settings.periode_mulai ? `Saldo Awal Bulan (Saldo Bersih ${tgl(tanggalSaldoBersih(db))})` : 'Saldo Awal Bulan';

/** Bulan pertama wajib IPL, mengikuti masa bayar: masuk tanggal 1–10 = bulan itu juga, sesudahnya = bulan berikutnya. Padanan public.hitung_mulai_ipl. */
export const hitungMulaiIpl = (tanggal) => !tanggal ? '' : +tanggal.slice(8, 10) <= 10 ? bulanDari(tanggal) : tambahBulan(bulanDari(tanggal), 1);
/** Status hunian (warga.status_hunian), terpisah dari status rumah Aktif/Kosong/Pindah. */
export const HUNIAN = { milik_sendiri: 'Milik Sendiri', kontrak: 'Kontrak' };
export const labelHunian = (w) => HUNIAN[w.status_hunian] || HUNIAN.milik_sendiri;

// ---------- Bebas Ronda ----------
export const ALASAN_BEBAS = ['Pengurus RT', 'Pengurus RW', 'Petugas keamanan', 'Kepala keluarga tidak ada', 'Kondisi kesehatan / lansia'];
export const MAKS_ALASAN_BEBAS = 100;

// ---------- Tautan Data Warga <-> Menu Ronda ----------
/** Peserta ronda: rumah Aktif yang tidak ditandai Bebas Ronda. */
export const pesertaRonda = (w) => w.status === 'Aktif' && w.wajib_ronda !== false;
/** Isi bawaan bila database (atau data preview lama) belum mengenal jadwal fleksibel. */
export function lengkapiRonda(db) {
  if (!db.jadwal?.length) db.jadwal = [{ mulai: JANGKAR_RONDA, jumlah_regu: 8, susunan: null }];
  for (const j of db.jadwal) { if (!j.libur) j.libur = []; if (!j.pola) j.pola = 'mingguan'; if (!j.hari_aktif) j.hari_aktif = [0]; }   // migrasi-tunda-ronda.sql dan migrasi-pengaturan-ronda.sql
  db.ronda = { ...RONDA_BAWAAN, ...db.ronda };
  for (const w of db.warga) if (w.wajib_ronda == null) w.wajib_ronda = true;
  if (!db.ronda_malam) db.ronda_malam = [];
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
export const jepitMulai = (bulan, db) => akhirDari([bulan || BATAS_IPL, BATAS_IPL, db?.settings.periode_mulai || BATAS_IPL].sort());
/** Isi kolom mulai_ipl, yang kini hanya arsip: tetap selama tanggal masuk tidak berubah. lama = data warga yang tersimpan. Padanan privat.tulis_warga. */
export const mulaiOtomatis = (db, lama, tanggal) => jepitMulai(lama && (lama.tanggal_masuk || '') === (tanggal || '') ? lama.mulai_ipl : hitungMulaiIpl(tanggal), db);

// ---------- Rincian (tarif) IPL ----------
// db.rincian_ipl berisi satu baris per bulan mulai berlaku. Tagihan tiap bulan memakai rincian yang
// berlaku pada bulan itu, jadi kenaikan iuran tidak pernah mengubah bulan-bulan sebelumnya.
// Aturan yang sama ada di privat.rincian_pada (supabase/schema.sql).
const KET_KAS = 'Dana operasional lingkungan, termasuk gaji petugas keamanan Rp1.400.000/bulan';
/** Isi bawaan bila database (atau data preview lama) belum mengenal rincian IPL. */
export function lengkapiIpl(db) {
  const s = db.settings;
  if (!db.rincian_ipl?.length) db.rincian_ipl = [{ berlaku_mulai: BATAS_IPL, updated_at: null, updated_by: '',
    pos: [['Iuran Rukun Kematian (Rukem)', s.ipl_rukem, '', 'rukem'], ['Pengelolaan Sampah', s.ipl_sampah, '', 'sampah'], ['Operasional & Keamanan', s.ipl_kas, KET_KAS, 'kas']].map(([nama, nominal, keterangan, kantong]) => ({ nama, nominal, keterangan, kantong })),
    catatan: 'Berdasarkan kesepakatan warga Perumahan Kutabumi 7 Astina Blok C. Dana operasional digunakan untuk kebutuhan lingkungan termasuk gaji petugas keamanan Rp1.400.000/bulan.' }];
  db.rincian_ipl.sort((a, b) => a.berlaku_mulai < b.berlaku_mulai ? -1 : 1);
  return db;
}
export const rincianPada = (db, bulan) => cariAkhir(db.rincian_ipl, (r) => r.berlaku_mulai <= bulan) || db.rincian_ipl[0];
export const totalPos = (pos) => pos.reduce((a, p) => a + p.nominal, 0);
/** Rincian tarif menurut jenis iuran dan totalnya, hanya sebagai patokan: { kas, sampah, rukem, total }. */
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
  db.peta = new Map(db.ipl.filter((i) => !i.dibatalkan_pada).map((i) => [i.warga_id + '|' + i.bulan, i]));
  // Menempel di peta supaya selalu dibuat dan dibuang bersama.
  if (db.ipl_tidak_wajib) db.peta.kuning = new Map(db.ipl_tidak_wajib.map((t) => [t.warga_id + '|' + t.bulan, t]));
  db.buku = null;
  return db;
}
export const iplDari = (db, w, bulan) => db.peta.get(w.id + '|' + bulan);
/** Tanda "Tidak wajib IPL" bulan itu: { keterangan, dicatat_oleh }, atau undefined. */
export const kuningDari = (db, w, bulan) => db.peta.kuning?.get(w.id + '|' + bulan);
/** Lunas atau tidak, juga untuk bulan di tahun yang datanya belum dimuat (lihat db.lintas di data/store.js). */
export function sudahLunas(db, w, bulan) {
  if (iplDari(db, w, bulan)) return true; const th = +bulan.slice(0, 4);
  if (!db.lintas || db.ringkasan[th]) return false;
  return th < db.lintas.tahun ? !db.lintas.belum[w.id]?.includes(bulan) : !!db.lintas.depan[w.id]?.includes(bulan);
}
/** Bulan pertama yang dihitung. Selama migrasi-ipl-tidak-wajib.sql belum dijalankan (db.ipl_tidak_wajib belum ada), aturan lama tetap dipakai. */
export const mulaiTagih = (db, w) => jepitMulai(db.ipl_tidak_wajib ? '' : w.mulai_ipl, db);
/** Semua rumah wajib IPL setiap bulan, kecuali bulan yang ditandai "Tidak wajib IPL". Status rumah tidak ikut menentukan. */
export const wajibIpl = (db, w, bulan) => bulan >= mulaiTagih(db, w) && (db.ipl_tidak_wajib ? !kuningDari(db, w, bulan) : w.status === 'Aktif');
/** lunas | menunggak | belum (belum jatuh tempo) | kuning (tidak wajib IPL) | netral (hanya aturan lama). Lunas selalu menang. */
export function statusIpl(db, w, bulan, hariIni) {
  if (!wajibIpl(db, w, bulan)) return iplDari(db, w, bulan) ? 'lunas' : kuningDari(db, w, bulan) ? 'kuning' : 'netral';
  if (sudahLunas(db, w, bulan)) return 'lunas';
  const kini = bulanDari(hariIni);
  if (bulan < kini) return 'menunggak';
  if (bulan === kini && Number(hariIni.slice(8, 10)) > db.settings.tgl_jatuh_tempo) return 'menunggak';
  return 'belum';
}
export function tunggakan(db, w, hariIni) {
  const hasil = [];
  for (let b = mulaiTagih(db, w); b <= bulanDari(hariIni); b = tambahBulan(b, 1)) if (statusIpl(db, w, b, hariIni) === 'menunggak') hasil.push(b);
  return hasil;
}
export function rekapIpl(db, bulan, hariIni) {
  const r = { lunas: [], menunggak: [], belum: [], kuning: [], netral: [] };
  for (const w of db.warga) r[statusIpl(db, w, bulan, hariIni)].push(w);
  return { ...r, wajib: r.lunas.length + r.menunggak.length + r.belum.length };
}

// ---------- Daftar status IPL di Beranda ----------
export const STATUS_IPL = { lunas: 'Lunas', menunggak: 'Menunggak', belum: 'Belum bayar' };
/**
 * Isi ketiga kotak Beranda. Beda dengan rekapIpl yang hanya melihat satu bulan: rumah yang masih punya tunggakan bulan mana pun
 * selalu masuk Menunggak, jadi Lunas benar-benar bersih dan Belum bayar hanya soal bulan berjalan.
 * wajib dan kuning hanya soal bulan ini: rumah yang bulan ini tidak wajib IPL tidak masuk target walaupun punya tunggakan lama.
 */
export function kelompokIpl(db, bulan, hariIni) {
  const r = { lunas: [], menunggak: [], belum: [] }, kini = rekapIpl(db, bulan, hariIni);
  for (const w of db.warga) { const s = tunggakan(db, w, hariIni).length ? 'menunggak' : statusIpl(db, w, bulan, hariIni); if (r[s]) r[s].push(w); }
  return { ...r, wajib: kini.wajib, kuning: kini.kuning.length };
}
/** 3 -> '3 bulan', 12 -> '1 tahun', 14 -> '1 tahun 2 bulan' */
export const lamaBulan = (n) => [n >= 12 && `${Math.floor(n / 12)} tahun`, n % 12 > 0 && `${n % 12} bulan`].filter(Boolean).join(' ');
/** Baris panel dan PDF: { no, no_rumah, nama, ket, nominal }, urut blok dan nomor. Sengaja tanpa No. HP. */
export function daftarStatusIpl(db, jenis, bulan, hariIni) {
  return kelompokIpl(db, bulan, hariIni)[jenis].sort(urutRumah).map((w, i) => {
    let ket, nominal = 0;
    if (jenis === 'lunas') { let b = bulan; while (sudahLunas(db, w, tambahBulan(b, 1))) b = tambahBulan(b, 1); ket = b === bulan ? `Lunas (${namaBulan(bulan)})` : `Lunas s/d ${bulanPendek(b)}`; }
    else {
      const t = jenis === 'belum' ? [bulan] : tunggakan(db, w, hariIni); nominal = jumlahTarif(db, t).total;
      ket = `${jenis === 'belum' ? `Belum bayar (${namaBulan(bulan)})` : `Menunggak ${lamaBulan(t.length)} (${rangkumBulan(t).replace(/ – /g, '–')})`} • ${rp(nominal)}`;
    }
    return { no: i + 1, no_rumah: w.no_rumah, nama: w.nama, ket, nominal };
  });
}

// ---------- Buku besar: gabungan IPL + transaksi + kompensasi ronda ----------
const danaDari = (kantong) => kantong === 'ronda' ? 'ronda' : 'kas';
const saldoAwal = (s, dana) => dana === 'ronda' ? s.saldo_awal_ronda || 0 : (s.saldo_awal_kas || 0) + (s.saldo_awal_sampah || 0) + (s.saldo_awal_rukem || 0);
/** Kiriman database lama masih terpisah menjadi kas/sampah/rukem/ronda; di sini disatukan. Aman dipanggil berulang. */
export const satukanSaldo = (o) => ({ kas: (o.kas || 0) + (o.sampah || 0) + (o.rukem || 0), ronda: o.ronda || 0 });
export function satukanRingkasan(r) {
  const k = r.kantong, jml = (d, x) => d.reduce((a, n) => a + (k[n]?.[x] || 0), 0), satu = (...d) => Object.fromEntries(['awal', 'masuk', 'keluar', 'akhir'].map((x) => [x, jml(d, x)]));
  return { tahun: r.tahun, kantong: { kas: satu('kas', 'sampah', 'rukem'), ronda: satu('ronda') } };
}
const batalDari = (x) => x.dibatalkan_pada ? { pada: x.dibatalkan_pada, oleh: x.dibatalkan_oleh || '' } : null;
/**
 * Semua uang masuk dan keluar, terlama dulu. dana = kas | ronda. Yang dibatalkan tetap ada (batal terisi) tetapi tidak pernah dihitung.
 * IPL yang sudah termasuk Saldo Bersih tidak ada di sini, karena uangnya tidak masuk lagi.
 */
export function bukuBesar(db) {
  if (db.buku) return db.buku;
  const kuitansi = new Map();
  for (const i of db.ipl) {
    if (i.termasuk_saldo_awal) continue;
    const kunci = i.no_kuitansi + '|' + (i.dibatalkan_pada || ''); let g = kuitansi.get(kunci);
    if (!g) kuitansi.set(kunci, g = { id: i.no_kuitansi, sumber: 'ipl', tanggal: i.tanggal_bayar, jenis: 'masuk', dana: 'kas', kategori: 'IPL', warga_id: i.warga_id, no_rumah: i.no_rumah, nama: i.nama, bulan: [], jumlah: 0, oleh: i.dicatat_oleh, dicatat: i.dibuat_pada || '', batal: batalDari(i) });
    g.bulan.push(i.bulan); g.jumlah += i.nominal;
  }
  const daftar = [...kuitansi.values()], tagihan = new Map(db.kewajiban.map((k) => [k.id, k]));
  for (const t of db.transaksi) daftar.push({ id: t.id, sumber: t.kewajiban_id ? 'tagihan' : 'manual', tanggal: t.tanggal, jenis: t.jenis, dana: danaDari(t.kantong), kategori: t.kategori, ket: t.keterangan, penerima: t.penerima || '', nota: t.nota_path || '', notaBersih: !!t.nota_dibersihkan_pada, jumlah: t.jumlah, oleh: t.dicatat_oleh, dicatat: t.dibuat_pada || '', batal: batalDari(t), tagihan: tagihan.get(t.kewajiban_id), kewajiban_id: t.kewajiban_id, susulan: t.absensi_id || '' });
  for (const s of db.setoran) if (s.status === DITERIMA) daftar.push({ id: s.id, sumber: 'kompensasi', malam: s.tanggal_ronda, bagi: db.ronda_malam?.find((m) => m.tanggal === s.tanggal_ronda)?.bagi_kompensasi, tanggal: s.tanggal_terima, jenis: 'masuk', dana: 'ronda', kategori: 'Kompensasi Ronda', ket: `Kompensasi ronda ${s.nama} (Group ${s.grup})`, jumlah: s.nominal, oleh: s.diterima_oleh, dicatat: s.diterima_pada || '', batal: null });
  const urut = (a, b) => a < b ? -1 : a > b ? 1 : 0, waktu = (e) => e.dicatat ? Date.parse(e.dicatat) : 0;
  return db.buku = daftar.sort((a, b) => urut(a.tanggal, b.tanggal) || waktu(a) - waktu(b));
}
/** 'IPL Blok C2 No. 5 Nama — Jan s/d Des 2027' */
export const ketIpl = (e) => `IPL ${alamatNama(e.no_rumah, e.nama)} — ${rangkumBulan(e.bulan).replace(/ – |–/g, ' s/d ')}`;
// Dua bentuk db: lengkap (mesin lokal, Backup Excel) menghitung semuanya dari awal pembukuan; bertahun (portal)
// memakai saldo awal kiriman server di db.ringkasan[tahun] dan saldo terkini di db.lintas, lalu hanya
// menjumlahkan transaksi tahun itu. Saldo awal pembukuan selalu masuk tepat satu kali.
const arah = (e) => e.batal ? 0 : e.jenis === 'masuk' ? 1 : -1;
/** { tahun, kantong: { kas: { awal, masuk, keluar, akhir }, ronda: {...} } } */
export function ringkasTahun(db, tahun) {
  if (db.ringkasan) return db.ringkasan[+tahun] || (() => { throw new Error(`Data tahun ${tahun} belum dimuat.`); })();
  const th = String(tahun), kantong = Object.fromEntries(POS.map((k) => [k, { awal: saldoAwal(db.settings, k), masuk: 0, keluar: 0 }]));
  for (const e of bukuBesar(db)) { if (e.batal) continue; const t = e.tanggal.slice(0, 4), k = kantong[e.dana]; if (t < th) k.awal += e.jumlah * arah(e); else if (t === th) k[e.jenis] += e.jumlah; }
  for (const k of POS) kantong[k].akhir = kantong[k].awal + kantong[k].masuk - kantong[k].keluar;
  return { tahun: +tahun, kantong };
}
/** Saldo satu dana sampai akhir tanggal tertentu, atau saldo terkini dari seluruh catatan. */
export function saldo(db, dana, sampai) {
  const jml = (awal, d) => d.reduce((n, e) => n + (e.dana === dana ? e.jumlah * arah(e) : 0), awal);
  if (!sampai) return db.lintas ? db.lintas.saldo[dana] : jml(saldoAwal(db.settings, dana), bukuBesar(db));
  const th = sampai.slice(0, 4); return jml(ringkasTahun(db, th).kantong[dana].awal, bukuBesar(db).filter((e) => e.tanggal.slice(0, 4) === th && e.tanggal <= sampai));
}
/** Mutasi setahun seperti rekening koran, terlama dulu. Tiap baris membawa sisa saldo sesudahnya; baris batal tidak mengubah saldo. */
export function mutasiTahun(db, tahun, dana) {
  let n = ringkasTahun(db, tahun).kantong[dana].awal;
  return bukuBesar(db).filter((e) => e.dana === dana && e.tanggal.slice(0, 4) === String(tahun)).map((e) => { n += e.jumlah * arah(e); return { ...e, saldo: n }; });
}
/** Satu bulan satu dana: { awal, masuk, keluar, akhir, baris, ipl }. ipl = pembayaran IPL bulan itu, yang di layar digabung menjadi satu baris. */
export function mutasiBulan(db, bulan, dana) {
  const semua = mutasiTahun(db, bulan.slice(0, 4), dana), r = { awal: ringkasTahun(db, bulan.slice(0, 4)).kantong[dana].awal, masuk: 0, keluar: 0, baris: [], ipl: { daftar: [], jumlah: 0, rumah: 0, batal: 0 } };
  for (const e of semua) { const b = bulanDari(e.tanggal); if (b < bulan) r.awal = e.saldo; else if (b === bulan) { if (!e.batal) r[e.jenis] += e.jumlah; (e.sumber === 'ipl' ? r.ipl.daftar : r.baris).push(e); } }
  const sah = r.ipl.daftar.filter((e) => !e.batal); Object.assign(r.ipl, { jumlah: sah.reduce((a, e) => a + e.jumlah, 0), rumah: new Set(sah.map((e) => e.warga_id)).size, batal: r.ipl.daftar.length - sah.length });
  return { ...r, akhir: r.awal + r.masuk - r.keluar };
}
/** Rekapan akhir bulan. Dipakai layar, PDF, dan Excel supaya angkanya selalu sama. Kas Ronda selalu terpisah. */
export function rekapBulan(db, bulan) {
  const k = mutasiBulan(db, bulan, 'kas'), o = mutasiBulan(db, bulan, 'ronda'), sah = (d, jenis) => d.filter((e) => !e.batal && e.jenis === jenis), keluar = sah(k.baris, 'keluar');
  const jenisDari = (e) => e.sumber !== 'tagihan' ? '' : e.tagihan?.jenis || (/sampah/i.test(e.kategori) ? 'sampah' : /rukem/i.test(e.kategori) ? 'rukem' : 'gaji');
  return { bulan, awal: k.awal, masuk: k.masuk, keluar: k.keluar, akhir: k.akhir, ipl: k.ipl, lain: sah(k.baris, 'masuk'),
    tagihan: tagihanBulan(db, bulan).map((t) => { const daftar = keluar.filter((e) => jenisDari(e) === t.jenis); return { ...t, daftar, jumlah: daftar.reduce((a, e) => a + e.jumlah, 0) }; }),
    operasional: keluar.filter((e) => !jenisDari(e)), ronda: { awal: o.awal, masuk: o.masuk, keluar: o.keluar, akhir: o.akhir, daftarMasuk: sah(o.baris, 'masuk'), daftarKeluar: sah(o.baris, 'keluar') } };
}

// ---------- Tagihan rutin: Keamanan, Sampah, Rukem ----------
export const totalGaji = (s) => s.jumlah_petugas * s.gaji_per_orang;
/** Status tiap tagihan satu bulan. bayar = pembayaran yang berlaku, atau undefined bila belum dibayar. */
export const tagihanBulan = (db, bulan) => JENIS_TAGIHAN.map((jenis) => ({ jenis, ...TAGIHAN[jenis], bulan, bayar: db.kewajiban.find((k) => k.jenis === jenis && k.bulan === bulan && !k.dibatalkan_pada) }));
/** Contekan untuk Bendahara. Hanya bantuan, tidak pernah mengunci nominal. */
export function patokanTagihan(db, jenis, bulan, hariIni) {
  const r = rekapIpl(db, bulan, hariIni), warga = db.warga.filter((w) => w.status === 'Aktif').length, lunas = r.lunas.length;
  if (jenis === 'gaji') return { warga, lunas, tarif: 0, nominal: totalGaji(db.settings) };
  const tarif = tarifIpl(db, bulan)[jenis]; return { warga, lunas, tarif, nominal: tarif * warga, nominalLunas: tarif * lunas };
}
export const bulanTutup = (db) => db.lintas ? db.lintas.bulan_tutup : db.tutup_buku.map((t) => t.bulan).sort();
/** Bulan sebelum bulan terakhir yang ditutup ikut terkunci, karena mengubahnya menggeser saldo yang sudah ditutup. */
export const terkunci = (db, bulan) => bulan <= (akhirDari(bulanTutup(db)) || '');

// ---------- Ronda ----------
// Pengaturan Ronda (db.ronda): status aktif, pola hari, dan jam. Bawaannya kondisi Blok C, dipakai juga bila database belum memuat
// migrasi-pengaturan-ronda.sql. Hari memakai angka hariKe: 0 = Minggu ... 6 = Sabtu.
export const RONDA_BAWAAN = { ronda_aktif: true, ronda_keterangan_nonaktif: 'Saat ini tidak ada jadwal ronda warga.', ronda_pola: 'mingguan', ronda_hari_aktif: [0], ronda_jam_mulai: 0, ronda_jam_selesai: 4, ronda_batas_absen: 9, ronda_berlaku_mulai: JANGKAR_RONDA, ronda_masa_nonaktif: [] };
const atur = (db) => db.ronda || RONDA_BAWAAN;
export const rondaAktif = (db) => atur(db).ronda_aktif;
export const jamTeks = (n) => `${dua(n)}.00`;
/** '00.00–04.00 WIB' */
export const jamRonda = (db) => `00.00–${jamTeks(atur(db).ronda_jam_selesai)} WIB`;
export const batasTeks = (db) => jamTeks(atur(db).ronda_batas_absen);
/** ['Senin','Rabu','Jumat'] -> 'Senin, Rabu, dan Jumat' */
const dirangkai = (d) => d.length < 3 ? d.join(' dan ') : `${d.slice(0, -1).join(', ')}, dan ${akhirDari(d)}`;
export const namaHari = (hari) => dirangkai(hari.map((h) => HARI[h]));
/** 'setiap malam Minggu', 'setiap malam', atau 'setiap malam Senin, Rabu, dan Jumat' */
export const kapanRonda = (hari) => hari.length === 7 ? 'setiap malam' : `setiap malam ${namaHari(hari)}`;
/** Sebutan satu malam: ronda pukul 00.00 hari Minggu = 'malam Minggu'. */
export const malamHari = (t) => `malam ${HARI[hariKe(t)]}`;
/** Pola yang berlaku pada satu tanggal; di luar jadwal memakai Pengaturan Ronda. */
export const hariPada = (db, t) => jadwalPada(db, t)?.hari_aktif || atur(db).ronda_hari_aktif;
/** Seberapa jauh regu bergeser bila satu malam ditunda. */
export const mundurTeks = (hari) => hari.length === 1 ? 'mundur 1 minggu' : hari.length === 7 ? 'mundur 1 hari' : 'mundur ke hari ronda berikutnya';
export const majuTeks = (hari) => hari.length === 1 ? 'maju 1 minggu' : hari.length === 7 ? 'maju 1 hari' : 'maju ke hari ronda sebelumnya';

// Hari aktif ke-n (0 = tanggal mulai itu sendiri; boleh negatif). Dihitung langsung, tanpa perulangan sampai ketemu.
// Padanan privat.slot_ronda dan privat.urutan_ronda (supabase/schema.sql).
const geseran = (hari, mulai) => [0, 1, 2, 3, 4, 5, 6].filter((i) => hari.includes((hariKe(mulai) + i) % 7));
export const slotRonda = (mulai, hari, n) => { const k = hari.length, sisa = ((n % k) + k) % k; return tambahHari(mulai, (n - sisa) / k * 7 + geseran(hari, mulai)[sisa]); };
/** Banyaknya hari aktif pada mulai <= t < tanggal. */
const urutanSlot = (mulai, hari, tanggal) => { const d = selisihHari(tanggal, mulai); return Math.floor(d / 7) * hari.length + geseran(hari, mulai).filter((i) => i < d % 7).length; };
/** Hari aktif pertama pada atau setelah t. */
export const slotMulai = (hari, t) => slotRonda(t, hari, 0);
const adaHari = (hari, t) => hari.includes(hariKe(t));

// Tiap jadwal yang diterapkan tersimpan di db.jadwal (urut tanggal mulai) bersama polanya sendiri (hari_aktif), jadi mengganti pola
// tidak menggeser jadwal lama. Jadwal yang sudah diganti menyimpan `susunan` regunya, jadi malam sebelumnya tidak ikut berubah.
// Satu jadwal berlaku satu putaran saja (jumlah_regu malam ronda), atau sampai jadwal penggantinya mulai.
// Di luar itu tidak ada regu: jadwalPada dan grupPada mengembalikan null, tidak pernah diputar ulang.
// Malam yang ditunda dicatat di `libur` pada jadwalnya: malam itu tanpa regu, dan setiap malam setelahnya mundur ke hari aktif
// berikutnya. Tanggal regu selalu dihitung dari sini, jadi menghapus catatannya mengembalikan jadwal persis semula.
// Aturan yang sama ada di privat.jadwal_pada dan public.grup_ronda_pada (supabase/schema.sql).
const hariJ = (j) => j.hari_aktif || [0];
export const jadwalAktif = (db) => akhirDari(db.jadwal);
const pengganti = (db, j) => db.jadwal.find((x) => x.mulai > j.mulai);
/** Banyaknya malam satu jadwal, termasuk yang ditiadakan. Jadwal yang digantikan sebelum selesai dihitung sampai penggantinya mulai. */
export function panjangJadwal(db, j) { const n = j.jumlah_regu + j.libur.length, p = pengganti(db, j); return p ? Math.min(n, urutanSlot(j.mulai, hariJ(j), p.mulai)) : n; }
/** Malam terakhir dari satu jadwal. */
export const akhirJadwal = (db, j) => slotRonda(j.mulai, hariJ(j), panjangJadwal(db, j) - 1);
export function jadwalPada(db, tanggal) { const j = cariAkhir(db.jadwal, (x) => x.mulai <= tanggal); return j && tanggal <= akhirJadwal(db, j) ? j : null; }
/** Malam yang jatuh pada masa ronda dinonaktifkan: tidak dijadwalkan dan tidak pernah dianggap bolos. Padanan privat.malam_nonaktif. */
export const malamNonaktif = (db, t) => atur(db).ronda_masa_nonaktif.some((m) => t >= m.dari && (!m.sampai || t < m.sampai));
/** Catatan penundaan satu malam: { tanggal, alasan, keterangan, oleh, pada, jadwal_ikut, semula }, atau null. */
export const liburPada = (db, tanggal) => jadwalPada(db, tanggal)?.libur.find((l) => l.tanggal === tanggal) || null;
export function grupPada(db, tanggal) {
  const j = jadwalPada(db, tanggal); if (!j || !adaHari(hariJ(j), tanggal) || j.libur.some((l) => l.tanggal === tanggal) || malamNonaktif(db, tanggal)) return null;
  return HURUF[urutanSlot(j.mulai, hariJ(j), tanggal) - j.libur.filter((l) => l.tanggal < tanggal).length];
}
/** Semua malam satu jadwal, termasuk yang ditiadakan atau dinonaktifkan (grup null). */
export const malamJadwal = (db, j) => Array.from({ length: panjangJadwal(db, j) }, (_, i) => { const tanggal = slotRonda(j.mulai, hariJ(j), i); return { tanggal, grup: grupPada(db, tanggal) }; });
/** Malam bertugas pertama pada atau setelah satu tanggal: { tanggal, grup }, atau null bila belum ada jadwalnya. */
export function malamBerikut(db, dari) {
  for (const j of db.jadwal) if (akhirJadwal(db, j) >= dari) { const m = malamJadwal(db, j).find((x) => x.grup && x.tanggal >= dari); if (m) return m; }
  return null;
}
/** Malam ronda terdekat pada atau setelah satu tanggal, termasuk yang ditiadakan. Di luar jadwal: hari aktif terdekat menurut Pengaturan Ronda. */
export function malamTerdekat(db, dari) {
  for (const j of db.jadwal) if (akhirJadwal(db, j) >= dari) { const m = malamJadwal(db, j).find((x) => x.tanggal >= dari && !malamNonaktif(db, x.tanggal)); if (m) return m.tanggal; }
  return slotMulai(atur(db).ronda_hari_aktif, dari < JANGKAR_RONDA ? JANGKAR_RONDA : dari);
}

// ---------- Penundaan / peliburan malam ronda ----------
// Aturan yang sama ada di public.tunda_ronda dan public.batal_tunda_ronda (supabase/schema.sql).
export const ALASAN_LIBUR = ['Kerja Bakti Warga', 'Hajatan Warga', 'Cuaca / Hujan Deras', 'Kegiatan Lingkungan / Hari Besar', 'Lainnya'];
export const MAKS_KET_LIBUR = 150;
/** 'Hajatan Warga (pernikahan di Blok C2)', atau keterangannya saja untuk alasan Lainnya. */
export const sebabLibur = (l) => l.alasan === 'Lainnya' ? l.keterangan : l.alasan + (l.keterangan ? ` (${l.keterangan})` : '');
/** Regu yang seharusnya bertugas pada malam yang ditiadakan, beserta tanggal penggantinya. */
export function penggantiLibur(db, tanggal) { const j = jadwalPada(db, tanggal), m = malamBerikut(db, tanggal); return m && jadwalPada(db, m.tanggal) === j ? m : null; }
/** Hari aktif berikutnya setelah satu malam, menurut pola jadwal malam itu. */
export const malamGeser = (db, tanggal) => slotRonda(tanggal, hariJ(jadwalPada(db, tanggal)), 1);
/** Malam yang boleh ditunda sekarang: malam bertugas terdekat yang absensinya belum diisi dan batas absensinya belum lewat. absen = tanggal absensi terakhir. */
export function malamTunda(db, hariIni, jam, absen) {
  const awal = jam >= batasAbsen(db) ? tambahHari(hariIni, 1) : hariIni; return malamBerikut(db, absen >= awal ? tambahHari(absen, 1) : awal);
}
/** Jadwal berikutnya yang ikut bergeser karena jadwal j bertambah satu malam dan menyentuhnya: [{ jadwal, ke }]. */
export function jadwalIkut(db, j) {
  const h = []; let akhir = slotRonda(j.mulai, hariJ(j), panjangJadwal(db, j));
  for (const x of db.jadwal) if (x.mulai > j.mulai) { if (x.mulai > akhir) break; const ke = slotMulai(hariJ(x), tambahHari(akhir, 1)); h.push({ jadwal: x, ke }); akhir = slotRonda(ke, hariJ(x), panjangJadwal(db, x) - 1); }
  return h;
}
/**
 * Membatalkan satu penundaan. Letak jadwal berikutnya hanya bergantung pada banyaknya malam yang ditunda, jadi yang dikembalikan selalu
 * geseran terakhir; catatan geseran milik penundaan yang tersisa diturunkan satu per satu.
 */
export function batalkanLibur(db, tanggal) {
  const j = jadwalPada(db, tanggal), sisa = []; let geser;
  for (const l of j.libur) { if (l.tanggal > tanggal) { const { semula, ...lain } = l; sisa.push({ ...lain, ...geser }); } else if (l.tanggal < tanggal) { sisa.push(l); continue; } geser = { jadwal_ikut: l.jadwal_ikut || 0, ...(l.semula && { semula: l.semula }) }; }
  const lain = db.jadwal.filter((x) => x.mulai > j.mulai); if (geser.jadwal_ikut && lain.some((x) => x.libur.length)) throw new Error('Ada penundaan lain pada jadwal berikutnya. Batalkan yang itu lebih dulu.');
  lain.slice(0, geser.jadwal_ikut).forEach((x, i) => { x.mulai = geser.semula?.[i] || tambahHari(x.mulai, -7); }); j.libur = sisa;
}
/**
 * Tanggal mulai jadwal baru paling awal: hari aktif yang belum lewat batas absensinya, setelah absensi terakhir, setelah malam yang
 * ditiadakan, dan setelah masa nonaktif. Aturan yang sama diperiksa lagi di server.
 */
export function mulaiTersedia(db, hari, hariIni, jam, absen) {
  const t = [JANGKAR_RONDA, jam >= batasAbsen(db) ? tambahHari(hariIni, 1) : hariIni, absen && tambahHari(absen, 1), ...db.jadwal.flatMap((j) => j.libur.map((l) => tambahHari(l.tanggal, 1))), ...atur(db).ronda_masa_nonaktif.map((m) => m.sampai)];
  return slotMulai(hari, akhirDari(t.filter(Boolean).sort()));
}
/**
 * Satu halaman tab Jadwal = satu siklus utuh. Halaman 0..n-1 adalah jadwal tersimpan; di luar itu halaman kosong sepanjang satu siklus.
 * Halaman pertama setelah jadwal terakhir selalu memuat malam `dekat`, jadi tombol mundur dari sana langsung ke siklus terakhir.
 */
export function halamanJadwal(db, h, dekat) {
  const j = db.jadwal[h]; if (j) { const daftar = malamJadwal(db, j); return { daftar, mulai: j.mulai, akhir: akhirDari(daftar).tanggal }; }
  const x = h < 0 ? db.jadwal[0] : jadwalAktif(db), hari = hariJ(x), n = Math.max(1, x.jumlah_regu), p = panjangJadwal(db, x);
  const awal = h < 0 ? h * n : p + (h - db.jadwal.length + Math.max(0, Math.floor((urutanSlot(x.mulai, hari, dekat) - p) / n))) * n;
  const daftar = Array.from({ length: n }, (_, i) => ({ tanggal: slotRonda(x.mulai, hari, awal + i), grup: null })); return { daftar, mulai: daftar[0].tanggal, akhir: akhirDari(daftar).tanggal };
}
export const daftarGrup = (db) => HURUF.slice(0, jadwalAktif(db).jumlah_regu);

// ---------- Jam ronda (WIB) ----------
// Satu-satunya aturan waktu. Dipakai tab Jadwal, kotak pembuka absensi, kartu Beranda, dan lencana lewat lib/waktu-ronda.js.
// Padanan privat.jendela_absensi_warga (supabase/schema.sql). jam = 'HH:MM:SS' WIB.
const batasAbsen = (db) => `${dua(atur(db).ronda_batas_absen)}:00`;
/** Absensi warga terbuka: hari ronda itu, 00.00.00 sampai sebelum batas absensi. */
export const jendelaWarga = (db, tanggal, hari, jam) => rondaAktif(db) && tanggal === hari && jam < batasAbsen(db) && !!grupPada(db, tanggal);
export const infoWarga = (db, hari) => { const h = hariPada(db, hari); return `Pengisian warga dibuka ${h.length === 7 ? 'setiap hari' : `setiap ${namaHari(h)}`} pukul 00.00–${batasTeks(db)} WIB`; };
/**
 * Tahap satu malam: mendatang | ronda (00.00 sampai jam selesai) | menunggu (sampai batas absensi) | libur (ditiadakan) | selesai.
 * Hari itu juga selesai begitu absensinya terisi, atau tepat di batas absensi walaupun belum diisi.
 */
export function tahapRonda(db, tanggal, hari, jam, terisi) {
  if (tanggal > hari) return 'mendatang'; if (tanggal < hari || terisi || jam >= batasAbsen(db) || !rondaAktif(db)) return 'selesai';
  return !grupPada(db, tanggal) ? 'libur' : jam < `${dua(atur(db).ronda_jam_selesai)}:00` ? 'ronda' : 'menunggu';
}
const urutRegu = (a, b) => b.is_ketua - a.is_ketua || a.urutan - b.urutan || a.nama.localeCompare(b.nama);
/** Semua yang tercatat di satu regu, termasuk yang sedang Bebas Ronda atau rumahnya Kosong/Pindah. */
export const catatanGrup = (db, grup) => db.anggota.filter((a) => a.grup === grup && a.aktif).sort(urutRegu);
export const ikutRonda = (a) => !a.warga || pesertaRonda(a.warga);
/** Anggota yang benar-benar dijadwalkan. */
export const anggotaGrup = (db, grup) => catatanGrup(db, grup).filter(ikutRonda);
/** Pilihan grup beserta jumlah anggotanya, dan grup yang paling sedikit (tandanya hanya tampil bila tidak seri). */
export function opsiGrup(db) {
  const d = daftarGrup(db).map((g) => [g, anggotaGrup(db, g).length]), min = Math.min(...d.map(([, n]) => n)), rendah = d.filter(([, n]) => n === min).map(([g]) => g), sedikit = rendah[0];
  return { sedikit, opsi: d.map(([g, n]) => [g, `Group ${g} (${n} orang${rendah.length === 1 && g === sedikit ? ', paling sedikit' : ''})`]) };
}
/** Anggota aktif yang rumahnya belum ada di Data Warga (nama lama). */
export const tanpaRumah = (db) => db.anggota.filter((a) => a.aktif && !a.warga);
/** Nama lama yang sama atau mirip dengan warga ini: { anggota, sama }. Yang sama tepat satu ditautkan server saat disimpan. */
export function namaLama(db, w) {
  const d = tanpaRumah(db), sama = d.filter((a) => samaOrang(w, a)); if (sama.length === 1) return { anggota: sama[0], sama: true };
  const kata = (s) => rapiNama(s).split(' ').filter((k) => k.length > 2 && !uraiRumah(k)), punya = new Set(kata(w.nama)), mirip = sama[0] || d.find((a) => kata(a.nama).some((k) => punya.has(k)));
  return mirip ? { anggota: mirip, sama: false } : null;
}
/** Regu yang bertugas pada satu malam, menurut jadwal yang berlaku saat itu. Sejak hari ini, yang sudah Bebas Ronda, Kosong, atau Pindah tidak ikut lagi. */
export function anggotaPada(db, tanggal) {
  const jadwal = jadwalPada(db, tanggal), grup = grupPada(db, tanggal); if (!jadwal) return [];
  const { susunan } = jadwal;
  if (!susunan) return anggotaGrup(db, grup);
  const punya = new Map(db.anggota.map((a) => [a.id, a]));
  return susunan.filter((s) => s.grup === grup && punya.has(s.id) && (tanggal < hariIniWIB() || ikutRonda(punya.get(s.id)))).map((s) => ({ ...punya.get(s.id), grup, is_ketua: s.ketua, urutan: s.urutan })).sort(urutRegu);
}
/** Petugas satu malam: absensi tersimpan + anggota regu bertugas yang belum diabsen. */
export function petugasMalam(db, tanggal) {
  const absen = db.absensi.filter((a) => a.tanggal === tanggal), regu = anggotaPada(db, tanggal);
  const ada = new Set(absen.map((a) => a.anggota_id));
  const urut = new Map([...db.anggota.map((a) => [a.id, jadwalPada(db, tanggal)?.susunan ? { ...a, is_ketua: false } : a]), ...regu.map((a) => [a.id, a])]);
  return [...absen.map((a) => ({ anggota_id: a.anggota_id, nama: a.nama, status: a.status, catatan: a.catatan, nominal: a.nominal_kompensasi, absensi_id: a.id, tersimpan: a.status, asal: a.status_asal || '' })),
    ...regu.filter((a) => !ada.has(a.id)).map((a) => ({ anggota_id: a.id, nama: a.nama, status: '', catatan: '' }))]
    .map((p) => ({ ...p, ketua: !!urut.get(p.anggota_id)?.is_ketua, warga: urut.get(p.anggota_id)?.warga || null, urutan: urut.get(p.anggota_id)?.urutan ?? 99, setoran: db.setoran.find((s) => s.absensi_id === p.absensi_id), susulan: p.asal ? db.transaksi.find((t) => t.absensi_id === p.absensi_id && !t.dibatalkan_pada) : null }))
    .map((p) => ({ ...p, nominal: p.nominal || p.setoran?.nominal || 0 }))
    .sort((a, b) => b.ketua - a.ketua || a.urutan - b.urutan);
}
export const malamRonda = (db, tanggal) => db.ronda_malam.find((m) => m.tanggal === tanggal) || { tanggal, catatan_umum: '', diisi_oleh: '', diisi_pada: null };
// ---------- Pembagian kompensasi ----------
// Rumus yang sama ada di privat.tulis_absensi (supabase/schema.sql). Kompensasi susulan tidak pernah ikut dihitung di sini.
/** Bagian Kas Ronda dari kompensasi satu malam: 1 orang seluruhnya untuk kopi/konsumsi, 2 orang atau lebih dibagi 50/50. */
export const porsiKas = (nominal) => nominal.length < 2 ? 0 : nominal.reduce((a, n) => a + Math.floor(n / 2), 0);
/** Salah hanya untuk malam yang setorannya sudah ada sebelum aturan 50/50; malam itu tetap 100% Kas Ronda dan tidak dihitung ulang. */
export const memakaiBagi = (db, tanggal) => db.kompensasi_siap !== false && (!!malamRonda(db, tanggal).bagi_kompensasi || !db.setoran.some((s) => s.tanggal_ronda === tanggal));
/** Empat poin aturan kompensasi untuk halaman Ronda dan poster. */
export const aturanKompensasi = (db) => { const n = rp(db.settings.kompensasi_ronda); return [
  `Kompensasi tidak hadir ${n}/orang, diserahkan langsung atau transfer ke Ketua Ronda (tertulis Kompensasi = sudah bayar; tidak hadir tanpa bayar dicatat Alfa/Izin/Sakit)`,
  `Hanya 1 orang kompensasi: ${n} penuh untuk kopi/konsumsi regu malam itu (Rp0 masuk Kas Ronda)`,
  '2 orang atau lebih: 50% untuk kopi/konsumsi regu ronda dan 50% masuk Kas Ronda',
  'Kompensasi susulan (dari Alfa/Izin/Sakit) masuk 100% ke Kas Ronda']; };
/** Rekap satu malam. Nominal memakai salinan yang tersimpan; tarif terbaru hanya untuk yang belum tersimpan. `kompensasi` dan `total` tidak termasuk susulan. */
export function rekapMalam(db, petugas, tanggal) {
  const jumlah = Object.fromEntries(STATUS_RONDA.map((s) => [s, petugas.filter((p) => p.status === s).length])), bayar = petugas.filter((p) => p.status === 'Kompensasi').map((p) => ({ ...p, nominal: p.nominal || db.settings.kompensasi_ronda }));
  const kompensasi = bayar.filter((p) => !p.asal), susulan = bayar.filter((p) => p.asal), jml = (d) => d.reduce((a, p) => a + p.nominal, 0), total = jml(kompensasi), bagi = memakaiBagi(db, tanggal), kas = bagi ? porsiKas(kompensasi.map((p) => p.nominal)) : total;
  const sama = new Set(kompensasi.map((p) => p.nominal)).size < 2, tarif = kompensasi[0]?.nominal ?? db.settings.kompensasi_ronda, diterima = kompensasi.reduce((a, p) => a + (p.setoran?.status === DITERIMA ? p.setoran.nominal : 0), 0);
  return { jumlah, belum: petugas.filter((p) => !p.status).length, kompensasi, susulan, totalSusulan: jml(susulan), total, bagi, kas, kopi: total - kas, diterima, titip: kas - diterima,
    ket: !kompensasi.length ? '' : !bagi ? 'Malam ini memakai aturan lama: seluruhnya masuk Kas Ronda.' : kompensasi.length === 1 ? `Khusus 1 orang: ${rp(total)} penuh untuk kopi/konsumsi regu ronda (tidak masuk Kas Ronda).` : `${kompensasi.length} orang: dibagi 50% kopi/konsumsi regu ronda dan 50% Kas Ronda.`,
    rumus: sama ? `${kompensasi.length} × ${rp(tarif)}` : `${kompensasi.length} warga` };
}
/** 'Rp50.000 titip di Ketua Ronda, Rp25.000 sudah diterima' */
export const statusKas = (r) => !r.kas ? 'Tidak ada yang masuk' : !r.diterima ? TITIP : r.titip > 0 ? `${rp(r.diterima)} sudah diterima, ${rp(r.titip)} ${TITIP}` : 'Sudah diterima';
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
