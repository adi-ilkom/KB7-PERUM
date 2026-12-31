// Pintu tunggal data: memilih backend online (Supabase) atau demo (localStorage).
import { SUPABASE_URL, SUPABASE_ANON_KEY } from '../config.js?v=20261231-11';
import { siapkan, satukanSaldo, satukanRingkasan, tautkanRonda, lengkapiRonda, lengkapiIpl, jepitMulai, berhak, izinAkun, jendelaWarga, rondaAktif, LABEL_PERAN } from '../lib/logic.js?v=20261231-11';
import { hariIniWIB, urutRumah, pukulWIB, aturSelisih } from '../lib/util.js?v=20261231-11';
import { PENGELOLA_PBB } from '../lib/pbb.js?v=20261231-11';
import { TABEL_TAHUN } from '../lib/tahun.js?v=20261231-11';

export const ONLINE = /^https?:\/\/\S+$/.test(SUPABASE_URL) && SUPABASE_ANON_KEY.length > 20 && !/YOUR|ISI|xxxx/i.test(SUPABASE_URL + SUPABASE_ANON_KEY);
export const store = { db: null, peran: null, jabatan: '', permissions: null, nama: '', backend: null, uji: false };

export async function mulaiStore() {
  store.backend = ONLINE ? await (await import('./online.js?v=20261231-11')).buat() : await (await import('./demo.js?v=20261231-11')).buat();
}
export const hariIni = () => store.backend?.hariIni?.() ?? hariIniWIB();

/** Benar bila warga sedang boleh mengisi absensi malam itu. Server memeriksa ulang saat menyimpan. */
export const absensiBuka = (tanggal) => !!store.db?.absen_siap && jendelaWarga(store.db, tanggal, hariIni(), pukulWIB());

/**
 * Muatan awal hanya berisi tahun berjalan (`isi`) dan ringkasan lintas tahun (`lintas`). Tahun lain diminta
 * lewat muatTahun() saat dibuka, lalu digabung ke store.db. store.perlu = tahun yang sedang tampil di layar,
 * supaya ikut disegarkan setelah ada yang disimpan.
 */
store.perlu = new Set();
let bagian = new Map(), sedang = new Map();
const kunciBaris = (t, x) => t === 'tutup_buku' ? x.bulan : t === 'ronda_malam' ? x.tanggal : x.id;
function gabung(d) {
  const isi = [...bagian.values()].sort((a, b) => a.tahun - b.tahun);
  for (const t of TABEL_TAHUN) { const m = new Map(); for (const x of [...isi.flatMap((b) => b[t] || []), ...(t === 'setoran' ? d.lintas.titip : [])]) m.set(kunciBaris(t, x), x); d[t] = [...m.values()]; }
  d.setoran.sort((a, b) => a.tanggal_ronda < b.tanggal_ronda ? -1 : a.tanggal_ronda > b.tanggal_ronda ? 1 : 0);
  d.ringkasan = Object.fromEntries(isi.map((b) => [b.tahun, b.ringkasan]));
  // Pembayaran yang dicatat saat alamat masih kosong memakai alamat yang dilengkapi kemudian.
  const rumah = new Map(d.warga.map((w) => [w.id, w.no_rumah])); for (const i of d.ipl) if (!i.no_rumah) i.no_rumah = rumah.get(i.warga_id);
  return siapkan(d);
}
/** Melengkapi data yang belum dikenal database lama, menautkan regu, dan mengurutkan warga. */
function olah(d) {
  d.ronda_siap = !!d.jadwal; d.atur_ronda_siap = !!d.ronda; lengkapiRonda(d);   // migrasi-jadwal-ronda.sql dan migrasi-pengaturan-ronda.sql
  d.rincian_siap = !!d.rincian_ipl; lengkapiIpl(d);   // migrasi-rincian-ipl.sql
  // `izin` berasal dari migrasi-akun-pengurus.sql; tanpa itu izin mengikuti tipe akunnya.
  d.akun_siap = !!d.izin; for (const a of d.staff) { a.permissions = izinAkun(a); if (!a.jabatan) a.jabatan = LABEL_PERAN[a.peran]; }
  d.warga.sort(urutRumah); for (const w of d.warga) w.mulai_ipl = jepitMulai(w.mulai_ipl, d);
  return tautkanRonda(d);
}
async function ambilTahun(tahun) {
  const b = await store.backend.tahun(tahun); if (!b?.ok) throw new Error('Sesi berakhir. Silakan masuk kembali.'); b.ringkasan = satukanRingkasan(b.ringkasan); return b;
}
let sinkron = 0;   // bertambah tiap kali jam disamakan, supaya jawaban yang datang terlambat tidak menimpanya
const samakan = (server, perangkat) => { const s = server - perangkat; aturSelisih(Math.abs(s) > 3000 ? s : 0); sinkron++; };
/** Menyamakan jam lewat kepala Date server situs (di GitHub Pages selalu waktu kini, walaupun Age berkasnya besar). Dipakai di halaman masuk (belum ada data) dan saat jam HP berubah. */
export async function sinkronJam() {
  if (!ONLINE || store.uji) return false;
  const n = sinkron, mulai = Date.now();
  try {
    const r = await fetch(`${location.pathname}?jam=${mulai}`, { method: 'HEAD', cache: 'no-store' }), t = Date.parse(r.headers.get('date'));
    if (!t || n !== sinkron || store.uji) return false;
    samakan(t + 500, (mulai + Date.now()) / 2); return true;
  } catch { return false; }   // luring: tetap memakai jam terakhir
}
export async function muatData() {
  const mulai = Date.now(), lain = store.db ? [...store.perlu].filter((t) => t !== store.db.lintas.tahun) : [];
  const [d, ...tambahan] = await Promise.all([store.backend.data(), ...lain.map((t) => ambilTahun(t).catch(() => null))]);
  if (!d?.ok) { store.db = null; store.peran = null; return false; }
  // Jam portal mengikuti jam server, bukan jam HP.
  if (d.waktu) samakan(Date.parse(d.waktu), (mulai + Date.now()) / 2);
  d.isi.ringkasan = satukanRingkasan(d.isi.ringkasan); d.lintas.saldo = satukanSaldo(d.lintas.saldo);
  d.absen_siap = !!d.isi.ronda_malam;   // migrasi-absensi-ronda-warga.sql
  d.kompensasi_siap = !!d.isi.bagi_siap;   // migrasi-kompensasi-ronda.sql
  bagian = new Map([...tambahan.filter(Boolean), d.isi].map((b) => [b.tahun, b])); sedang = new Map(); delete d.isi;
  store.db = gabung(olah(d)); store.peran = d.peran; store.nama = d.nama; store.permissions = d.izin || null; store.jabatan = d.jabatan || LABEL_PERAN[d.peran];
  return true;
}
export const tahunSiap = (tahun) => !!store.db?.ringkasan[+tahun];
/** Memuat satu tahun bila belum ada. Aman dipanggil berkali-kali; permintaan yang sama tidak dikirim dua kali. */
export function muatTahun(tahun) {
  const t = +tahun, db = store.db; if (tahunSiap(t)) return Promise.resolve();
  if (!sedang.has(t)) { const antre = sedang; antre.set(t, ambilTahun(t).then((b) => { if (store.db !== db) return muatTahun(t); bagian.set(t, b); gabung(db); }).finally(() => antre.delete(t))); }
  return sedang.get(t);
}
/** Seluruh tahun sekaligus, khusus Backup Excel. */
export async function dataLengkap() {
  const d = await store.backend.lengkap(); if (!d?.ok) throw new Error('Sesi berakhir. Silakan masuk kembali.');
  const rumah = new Map(d.warga.map((w) => [w.id, w.no_rumah])); for (const i of d.ipl) if (!i.no_rumah) i.no_rumah = rumah.get(i.warga_id);
  return siapkan(olah(d));
}
export const rpc = (nama, args = {}) => store.backend.rpc(nama, args);
/** Mengakhiri sesi dan mengosongkan data. Halaman lalu dimuat ulang oleh main.js supaya sisa di memori modul ikut hilang. */
export async function keluar() {
  try { await store.backend.keluar(); } finally {
    Object.assign(store, { db: null, peran: null, jabatan: '', permissions: null, nama: '' }); store.perlu.clear(); bagian = new Map(); sedang = new Map();
  }
}

// Hak akses tampilan (tabel HAK di lib/logic.js). Batas sebenarnya dijaga RPC di supabase/schema.sql.
const punya = (hak) => () => berhak(store, hak);
export const adalahAdmin = () => store.peran === 'master_admin';
export const bolehWarga = punya('warga');
export const bolehStatusRonda = punya('statusRonda');
/** Salah bila migrasi-ipl-tidak-wajib.sql belum dijalankan: aturan lama tetap dipakai dan kotak kuning belum bisa diatur. */
export const kuningSiap = () => !!store.db?.ipl_tidak_wajib;
/** Menandai bulan "Tidak wajib IPL". Bawaannya hanya Master Admin dan Bendahara; lainnya lewat centang di Akun Pengurus. */
export const bolehKuning = () => kuningSiap() && berhak(store, 'tidakWajibIpl');
/** Sakelar Master Admin untuk izin hapus warga akun RT. Belum ada di database (migrasi belum dijalankan) = mati. */
export const hapusRtAktif = () => store.db?.settings.hapus_warga_rt === true;
export const bolehHapusWarga = () => adalahAdmin() || (berhak(store, 'hapusWarga') && hapusRtAktif());
/** Salah bila migrasi-ipl-rata-status-hunian.sql belum dijalankan: isian Status hunian disembunyikan supaya pilihannya tidak hilang diam-diam. */
export const hunianSiap = () => !!store.db?.warga.every((w) => w.status_hunian);
/** Salah bila migrasi-ronda-info-struktur-tertaut.sql belum dijalankan: isian Alasan Bebas Ronda dan tautan Struktur Pengurus disembunyikan. */
export const tautanSiap = () => !!store.db?.warga.every((w) => w.alasan_bebas_ronda != null);
/** Salah bila migrasi-sinkron-warga-ronda.sql belum dijalankan: pilihan Grup Ronda di formulir Data Warga disembunyikan. */
export const pilihGrupSiap = () => !store.backend.online || store.db?.settings.pilih_grup_ronda === true;
export const bolehKeuangan = punya('keuangan');
/** Salah bila migrasi-kompensasi-ronda.sql belum dijalankan: aturan lama tetap dipakai dan Kas Ronda masih mengikuti izin Keuangan & IPL. */
export const kompensasiSiap = () => !!store.db?.kompensasi_siap;
/** Konfirmasi setoran, kompensasi susulan, dan transaksi Kas Ronda. */
export const bolehKasRonda = () => berhak(store, kompensasiSiap() ? 'kasRonda' : 'keuangan');
export const bolehTutupBuku = punya('tutupBuku');
/** Form Saldo Bersih 31 Desember 2026: tipe akunnya sama dengan Tutup Buku. */
export const bolehSaldoBersih = bolehTutupBuku;
/** Salah bila migrasi-kas-tunggal.sql belum dijalankan. */
export const kasSiap = () => !!store.db?.settings.tanggal_saldo_awal;
export const bolehRincian = punya('tarif');
/** Selama ronda dinonaktifkan, seluruh data ronda menjadi arsip yang hanya bisa dibaca. */
const punyaRonda = (hak) => () => !!store.db && rondaAktif(store.db) && berhak(store, hak);
export const bolehAbsensi = punyaRonda('absensi');
export const bolehTunda = punyaRonda('tunda');
export const bolehAnggota = punyaRonda('anggota');
/** Pola hari dan jam ronda. Tetap bernilai benar saat nonaktif supaya RT bisa membuka halamannya dan membaca keterangannya. */
export const bolehAturRonda = punya('aturRonda');
/** Arsip ronda selama dinonaktifkan. */
export const bolehArsipRonda = () => ['master_admin', 'rt', 'bendahara'].includes(store.peran);
export const bolehPengumuman = punya('pengumuman');
/** Catatan Pengurus: semua akun pengurus, tidak pernah warga. */
export const bolehCatatan = () => !!store.peran && store.peran !== 'warga';
/** Terkunci pada tipe akun, seperti privat.wajib di RPC-nya. */
export const bolehPbb = () => PENGELOLA_PBB.includes(store.peran);
