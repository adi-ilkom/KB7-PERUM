// DATA CONTOH untuk Mode Preview Lokal. Tidak dimuat saat Supabase aktif.
// Semua nama, nomor rumah, status bayar, dan absensi di file ini fiktif.
import { tambahHari, tambahBulan, bulanDari, namaBulan } from '../lib/util.js?v=20261231-10';
import { grupPada, STATUS_RONDA, JANGKAR_RONDA, TITIP, DITERIMA, saldo, siapkan } from '../lib/logic.js?v=20261231-10';
import { akhirDari } from '../lib/lawas.js?v=20261231-10';

export const ANGGOTA = Object.fromEntries(Object.entries({ A: 9, B: 8, C: 8, D: 8, E: 8, F: 9, G: 9, H: 8 })
  .map(([g, n]) => [g, Array.from({ length: n }, (_, i) => `Warga ${g}${i + 1}`)]));
export const PENGATURAN = {
  kop_nama: 'PERUMAHAN KUTABUMI 7 ASTINA', kop_blok: 'BLOK C, RT 002 / RW 016',
  kop_alamat: 'Kelurahan Sukatani, Kecamatan Rajeg, Kabupaten Tangerang, Provinsi Banten 15540',
  nama_ketua_rt: 'KETUA RT CONTOH', nama_bendahara: '', nama_ketua_ronda: '', periode_mulai: '2027-01',
  ipl_total: 55000, ipl_kas: 38000, ipl_sampah: 12000, ipl_rukem: 5000, kompensasi_ronda: 50000, tanggal_saldo_awal: '2026-12-31', saldo_bersih_pada: '2026-12-31T03:00:00Z',
  jumlah_petugas: 2, gaji_per_orang: 700000, tgl_mulai_bayar: 1, tgl_jatuh_tempo: 10,
  bank_nama: '', bank_rekening: '', bank_atas_nama: '', wa_bendahara: '', qris_statis: '',
  saldo_awal_kas: 3250000, saldo_awal_sampah: 0, saldo_awal_rukem: 0, saldo_awal_ronda: 350000,
};

/** Contoh Struktur Pengurus. Dipakai Mode Preview, dan Mode Uji Coba selama data aslinya masih kosong. */
export const contohStruktur = () => [
  ['Pengurus Inti', 'Ketua RW', 'Pengurus Contoh 1', '', '081200000001', 'Koordinasi antar-RT'], ['Pengurus Inti', 'Ketua RT', 'Pengurus Contoh 2', 'Blok C1 No. 1', '081200000002', ''],
  ['Pengurus Inti', 'Sekretaris', 'Pengurus Contoh 3', 'Blok C2 No. 5', '', 'Surat-menyurat dan data warga'], ['Pengurus Inti', 'Bendahara', 'Pengurus Contoh 4', 'Blok C3 No. 7', '081200000004', ''],
  ['Penasehat', 'Tokoh Masyarakat', 'Pengurus Contoh 5', '', '', ''], ['Seksi-Seksi', 'Seksi Keamanan & Ketertiban', 'Pengurus Contoh 6', 'Blok C4 No. 2', '081200000006', 'Koordinator ronda malam'],
  ['Seksi-Seksi', 'Seksi Kebersihan & Lingkungan', 'Pengurus Contoh 7', 'Blok C5 No. 3', '', ''],
].map(([kelompok, jabatan, nama, alamat, no_hp, keterangan], i, d) => ({ id: `contoh-${i + 1}`, kelompok, jabatan, nama, alamat, no_hp, keterangan, urutan: d.slice(0, i + 1).filter((x) => x[0] === kelompok).length }));

export function buatSeed(hariIni) {
  let benih = 7016; const acak = () => { benih = (benih * 1103515245 + 12345) % 2147483648; return benih / 2147483648; };
  let n = 0; const id = () => `demo-${++n}`;
  const s = PENGATURAN, kini = bulanDari(hariIni);
  const db = { settings: { ...s }, jadwal: [{ mulai: JANGKAR_RONDA, jumlah_regu: 8, susunan: null, libur: [] }], poster: null, warga: [], anggota: [], ipl: [], transaksi: [], kewajiban: [], tutup_buku: [], absensi: [], setoran: [], kegiatan: [], video: [], audit: [], pin: '123456', noKuitansi: 0,
    staff: [
      { username: 'admin', nama: 'Admin Contoh', peran: 'master_admin', aktif: true, password: 'admin123' },
      { username: 'bendahara', nama: 'Bendahara Blok C', peran: 'bendahara', aktif: true, password: 'bendahara123' },
      { username: 'rt', nama: 'RT', peran: 'rt', aktif: true, password: 'rt123' }] };

  // Rumah + anggota ronda
  const terpakai = new Set(); let blok = 1, no = 1;
  const rumahBaru = () => { for (;;) { const r = `C${blok}/${no}`; if (++no > 11) { no = 1; blok++; } if (!terpakai.has(r)) { terpakai.add(r); return r; } } };
  for (const [grup, daftar] of Object.entries(ANGGOTA)) daftar.forEach((nama, i) => {
    const m = nama.match(/^(.*) (C\d+\/\d+)$/), baru = nama === 'Warga A9';
    const w = { id: id(), no_rumah: m ? m[2] : rumahBaru(), nama: m ? m[1] : nama, no_hp: `0812${String(10000000 + n * 7919).slice(0, 8)}`, status: 'Aktif', tanggal_masuk: baru ? '2027-01-20' : null, mulai_ipl: baru ? '2027-02' : '2027-01', status_hunian: i === 2 ? 'kontrak' : 'milik_sendiri' };
    db.warga.push(w);
    db.anggota.push({ id: id(), warga_id: w.id, nama, grup, is_ketua: i === 0, catatan: baru ? 'Warga Baru' : '', aktif: true, urutan: i + 1 });
  });
  for (let i = 0; i < 5; i++) db.warga.push({ id: id(), no_rumah: rumahBaru(), nama: i === 4 ? 'Warga Pindah' : '', no_hp: '', status: i === 4 ? 'Pindah' : 'Kosong', tanggal_masuk: null, mulai_ipl: '2027-01', status_hunian: 'milik_sendiri' });

  // Pembayaran IPL. Uang sampai 31 Desember sudah termasuk saldo bersih, jadi beberapa warga yang membayar Januari di muka hanya dicentang (Rp0).
  const AWAL = '2026-12-31', cap = (tanggal) => `${tanggal}T${String(2 + n % 10).padStart(2, '0')}:20:00Z`;
  const bayar = (w, bulan, tanggal) => {
    const no_kuitansi = `IPL-${tanggal.slice(0, 7).replace('-', '')}-${String(++db.noKuitansi).padStart(5, '0')}`;
    for (const b of bulan) db.ipl.push({ id: id(), no_kuitansi, warga_id: w.id, no_rumah: w.no_rumah, nama: w.nama, bulan: b, tanggal_bayar: tanggal, nominal: 55000, kas: 38000, sampah: 12000, rukem: 5000, metode: acak() < .55 ? 'Transfer' : 'Tunai', catatan: '', dicatat_oleh: 'Bendahara', dibuat_pada: cap(tanggal), ...(tanggal <= AWAL && { nominal: 0, kas: 0, sampah: 0, rukem: 0, termasuk_saldo_awal: true }) });
  };
  const lunas = new Set(); const aktif = db.warga.filter((w) => w.status === 'Aktif');
  for (let b = s.periode_mulai; b <= kini; b = tambahBulan(b, 1)) for (const w of aktif) {
    if (b < w.mulai_ipl || lunas.has(w.id + b) || acak() > (b === kini ? .78 : .96)) continue;
    const t = b === s.periode_mulai && acak() < .1 ? AWAL : `${b}-${String(7 + Math.floor(acak() * 4)).padStart(2, '0')}`; if (t > hariIni) continue;
    const rapel = t > AWAL && acak() < .05 ? 3 : 1, daftar = Array.from({ length: rapel }, (_, i) => tambahBulan(b, i));
    daftar.forEach((x) => lunas.add(w.id + x)); bayar(w, daftar, t);
  }

  // Kewajiban + transaksi lain
  const kewajiban = (jenis, bulan, total, kantong, kategori, keterangan) => {
    const tanggal = `${bulan}-${jenis === 'gaji' ? '28' : '12'}`, k = { id: id(), jenis, bulan, tanggal, total, catatan: '', sebelum_pembukuan: false, dicatat_oleh: 'Bendahara', dibuat_pada: cap(tanggal) };
    db.kewajiban.push(k); db.transaksi.push({ id: id(), tanggal: k.tanggal, jenis: 'keluar', kantong, kategori, keterangan, penerima: jenis === 'gaji' ? '2 petugas keamanan' : `Pengurus ${kategori}`, nota_path: null, nota_dibersihkan_pada: null, jumlah: total, kewajiban_id: k.id, dicatat_oleh: 'Bendahara', dibuat_pada: cap(tanggal) });
  };
  const lain = [['14', 'keluar', 'kas', 'Lampu Jalan', 'Beli 3 lampu jalan', 275000, 'Mas Contoh'], ['16', 'masuk', 'kas', 'Donasi', 'Donasi warga untuk perbaikan portal', 400000, ''], ['19', 'keluar', 'kas', 'Fasum', 'Semen dan cat untuk portal Blok C', 325000, 'Toko Contoh'], ['21', 'keluar', 'ronda', 'Operasional Ronda', 'Kopi, gula, dan senter pos ronda', 135000, 'Ketua Ronda']];
  for (let b = s.periode_mulai, i = 0; b <= kini; b = tambahBulan(b, 1), i++) {
    for (const [hh, ...r] of [lain[i % lain.length], ['15', 'keluar', 'ronda', 'Operasional Ronda', 'Konsumsi pos ronda', 60000, 'Ketua Ronda']])
      if (`${b}-${hh}` <= hariIni) db.transaksi.push({ id: id(), tanggal: `${b}-${hh}`, jenis: r[0], kantong: r[1], kategori: r[2], keterangan: r[3], jumlah: r[4], penerima: r[5], nota_path: null, nota_dibersihkan_pada: null, kewajiban_id: null, dicatat_oleh: 'Bendahara', dibuat_pada: cap(`${b}-${hh}`) });
    if (b < kini) {
      kewajiban('gaji', b, 1400000, 'kas', 'Keamanan', `Bayar Keamanan ${namaBulan(b)}`);
      kewajiban('sampah', b, aktif.length * 12000, 'kas', 'Sampah', `Bayar Sampah ${namaBulan(b)}`);
      kewajiban('rukem', b, aktif.length * 5000, 'kas', 'Rukem', `Bayar Rukem ${namaBulan(b)}`);
    }
  }

  if (!db.ronda_malam) db.ronda_malam = [];
  // Absensi ronda s/d Minggu terakhir; dua malam terakhir masih titip
  // Tiap jadwal hanya berlaku satu putaran, jadi data contoh menerapkan jadwal baru setiap 8 minggu.
  while (tambahHari(akhirDari(db.jadwal).mulai, 56) <= hariIni) { const j = akhirDari(db.jadwal); j.susunan = db.anggota.map((a) => ({ id: a.id, grup: a.grup, ketua: a.is_ketua, urutan: a.urutan })); db.jadwal.push({ mulai: tambahHari(j.mulai, 56), jumlah_regu: 8, susunan: null, libur: [] }); }
  for (let t = JANGKAR_RONDA; t <= hariIni; t = tambahHari(t, 7)) { const bayar = []; for (const a of db.anggota.filter((x) => x.grup === grupPada(db, t))) {
    const r = acak(), status = STATUS_RONDA[r < .72 ? 0 : r < .87 ? 1 : r < .92 ? 2 : r < .97 ? 3 : 4];
    const ab = { id: id(), tanggal: t, anggota_id: a.id, nama: a.nama, grup: a.grup, status, catatan: status === 'Izin Kerja' ? 'Masuk shift malam' : '', dicatat_oleh: 'RT', nominal_kompensasi: status === 'Kompensasi' ? 50000 : 0 };
    db.absensi.push(ab); if (status === 'Kompensasi') bayar.push(ab);
  }
  // 1 orang: seluruhnya untuk kopi/konsumsi regu; 2 orang atau lebih: 50% masuk Kas Ronda.
  db.ronda_malam.push({ tanggal: t, catatan_umum: '', diisi_oleh: '', diisi_pada: null, bagi_kompensasi: true });
  for (const ab of bayar.length > 1 ? bayar : []) {
    const titip = t > tambahHari(hariIni, -14), terima = [tambahHari(t, 7), tambahHari(AWAL, 1)].sort()[1];
    db.setoran.push({ id: id(), absensi_id: ab.id, tanggal_ronda: t, nama: ab.nama, grup: ab.grup, nominal: 25000, status: titip ? TITIP : DITERIMA, tanggal_terima: titip ? null : terima, diterima_oleh: titip ? '' : 'Bendahara', diterima_pada: titip ? null : cap(terima) });
  } }

  db.kegiatan.push(
    { id: id(), judul: 'Kerja Bakti Bersih Selokan', tanggal: tambahHari(hariIni, 9), lokasi: 'Sepanjang Blok C1–C4', keterangan: 'Mohon membawa sapu dan cangkul. Konsumsi disediakan.', estimasi: 350000, realisasi: 0 },
    { id: id(), judul: 'Rapat Warga Triwulan', tanggal: tambahHari(hariIni, 16), lokasi: 'Pos Keamanan Blok C', keterangan: 'Pembahasan laporan kas dan rencana perbaikan fasum.', estimasi: 200000, realisasi: 0 },
    { id: id(), judul: 'Perbaikan Portal Blok C', tanggal: '2027-02-19', lokasi: 'Gerbang Blok C', keterangan: 'Pengecatan ulang dan perbaikan engsel portal.', estimasi: 350000, realisasi: 325000 });
  db.video.push({ id: id(), judul: 'Contoh Dokumentasi Kegiatan', tanggal: '2027-02-19', deskripsi: 'Contoh tampilan video. Admin dapat menggantinya dengan link kegiatan warga.', youtube_id: 'aqz-KE-bpKQ' });

  // Tutup buku semua bulan kecuali bulan berjalan & sebulan sebelumnya
  const catat = (waktu, pelaku, aksi, modul, ringkasan) => db.audit.push({ id: db.audit.length + 1, waktu, pelaku, pelaku_nama: '', aksi, modul, ringkasan });
  catat('2026-12-31T03:00:00Z', 'Bendahara', 'Ubah', 'Keuangan', 'Saldo Bersih per 2026-12-31: Kas Blok C Rp0 → Rp3.250.000, Kas Ronda Rp0 → Rp350.000');
  siapkan(db);
  for (let b = s.periode_mulai; b < tambahBulan(kini, -1); b = tambahBulan(b, 1)) {
    const akhir = tambahHari(tambahBulan(b, 1) + '-01', -1);
    db.tutup_buku.push({ bulan: b, saldo: Object.fromEntries(['kas', 'ronda'].map((k) => [k, saldo(db, k, akhir)])), ditutup_oleh: 'Bendahara', ditutup_pada: `${tambahBulan(b, 1)}-03T03:00:00Z` });
    catat(`${tambahBulan(b, 1)}-03T03:00:00Z`, 'Bendahara', 'Tutup Buku', 'Tutup Buku', `Buku ${b}: Terbuka → Ditutup`);
  }
  delete db.peta; delete db.buku;
  return db;
}
