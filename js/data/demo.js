// Backend Mode Preview: localStorage dengan aturan yang sama seperti RPC di supabase/schema.sql.
import { hariIniWIB, tambahHari, tambahBulan, bulanDari, akhirBulan, hariKe, rp } from '../lib/util.js';
import { KANTONG, LABEL_PERAN, TITIP, DITERIMA, JANGKAR_RONDA, STATUS_RONDA, grupPada, hitungMulaiIpl, hitungSetoran, saldo, siapkan, totalGaji } from '../lib/logic.js';

const KUNCI = 'kb7c_demo_v2', KUNCI_SESI = 'kb7c_demo_sesi', SIMULASI = '2027-03-12';
const gagal = (m) => { throw new Error(m); };
const teks = (v) => String(v ?? '').trim();
const idBaru = () => crypto.randomUUID?.() ?? 'id-' + Date.now().toString(36) + Math.random().toString(36).slice(2);

export async function buat() {
  // Pembukuan baru mulai Januari 2027, jadi preview memakai tanggal simulasi sampai tanggal itu terlewati.
  const nyata = hariIniWIB(), hariIni = nyata > SIMULASI ? nyata : SIMULASI;
  let db = null;
  try { db = JSON.parse(localStorage.getItem(KUNCI)); } catch { /* data rusak: buat ulang */ }
  const simpan = () => localStorage.setItem(KUNCI, JSON.stringify(db));
  const seed = async () => { db = (await import('../demo/seed.js')).buatSeed(hariIni); simpan(); };
  if (!db?.settings) await seed();

  let sesi = null; try { sesi = JSON.parse(sessionStorage.getItem(KUNCI_SESI)); } catch { /* abaikan */ }
  const setSesi = (s) => { sesi = s; s ? sessionStorage.setItem(KUNCI_SESI, JSON.stringify(s)) : sessionStorage.removeItem(KUNCI_SESI); };
  const wajib = (...p) => { if (!sesi || !p.includes(sesi.peran)) gagal(`Akun ${LABEL_PERAN[sesi?.peran] || ''} tidak berhak melakukan aksi ini.`); };
  const KELOLA = ['master_admin', 'bendahara'];
  const oleh = () => LABEL_PERAN[sesi.peran];
  const catat = (aksi, modul, ringkasan) => db.audit.push({ id: db.audit.length + 1, waktu: new Date().toISOString(), pelaku: oleh(), pelaku_nama: sesi.nama, aksi, modul, ringkasan });
  const beda = (a, b, label) => Object.entries(label).filter(([k]) => String(a[k] ?? '') !== String(b[k] ?? '')).map(([k, l]) => {
    const f = (v) => l[0] === '$' ? rp(v) : teks(v) || '(kosong)'; return `${l.replace('$', '')}: ${f(a[k])} → ${f(b[k])}`; }).join('; ');
  const cekBuku = (t) => {
    if (!t) gagal('Tanggal wajib diisi.'); const b = bulanDari(t);
    if (b < db.settings.periode_mulai) gagal(`Tanggal sebelum periode pembukuan dimulai (${db.settings.periode_mulai}).`);
    if (db.tutup_buku.some((x) => x.bulan === b)) gagal(`Buku bulan ${b} sudah ditutup. Hanya Master Admin yang bisa membukanya kembali.`);
  };
  const cari = (t, id, m) => db[t].find((x) => x.id === id) || gagal(m || 'Data tidak ditemukan.');
  const buang = (t, id) => { db[t] = db[t].filter((x) => x.id !== id); };
  const simpanWarga = (p) => {
    const no_rumah = teks(p.no_rumah).toUpperCase().replace(/\s/g, ''), nama = teks(p.nama), status = p.status || 'Aktif';
    if (!no_rumah) gagal('Nomor rumah wajib diisi.');
    if (status === 'Aktif' && !nama) gagal(`Nama wajib diisi untuk rumah aktif (${no_rumah}).`);
    if (db.warga.some((w) => w.no_rumah === no_rumah && w.id !== p.id)) gagal(`Rumah ${no_rumah} sudah terdaftar.`);
    const grup_ronda = status === 'Aktif' && /^[A-H]$/.test(p.grup_ronda || '') ? p.grup_ronda : null;
    const baru = { no_rumah, nama, no_hp: teks(p.no_hp), status, tanggal_masuk: p.tanggal_masuk || null, mulai_ipl: p.mulai_ipl || (p.tanggal_masuk ? hitungMulaiIpl(p.tanggal_masuk) : db.settings.periode_mulai), grup_ronda };
    let w, lama = null;
    if (p.id) {
      w = cari('warga', p.id); lama = { ...w }; Object.assign(w, baru);
      const d = [beda(lama, w, { no_rumah: 'No. Rumah', nama: 'Nama', status: 'Status', tanggal_masuk: 'Tanggal masuk', mulai_ipl: 'Mulai wajib IPL', grup_ronda: 'Group ronda' }), lama.no_hp !== w.no_hp && 'No. HP diperbarui'].filter(Boolean).join('; ');
      if (d) catat('Ubah', 'Data Warga', `Rumah ${lama.no_rumah} — ${d}`);
    } else {
      db.warga.push(w = { id: idBaru(), ...baru });
      catat('Tambah', 'Data Warga', `Rumah ${no_rumah} — ${nama || 'tanpa nama'} (${status}), mulai wajib IPL ${w.mulai_ipl}, group ronda ${grup_ronda || 'tidak ada'}`);
    }
    const m = db.anggota.find((a) => a.warga_id === w.id);
    if (m) {
      if (!grup_ronda) Object.assign(m, { aktif: false, is_ketua: false });
      else {
        if (lama && lama.nama !== nama && [lama.nama, `${lama.nama} ${lama.no_rumah}`].includes(m.nama)) m.nama = nama;
        Object.assign(m, { aktif: true, is_ketua: m.is_ketua && m.grup === grup_ronda, grup: grup_ronda });
      }
    } else if (grup_ronda) {
      const cocok = [nama, `${nama} ${no_rumah}`].map((x) => x.toLowerCase());
      const a = db.anggota.find((x) => !x.warga_id && x.aktif && x.grup === grup_ronda && cocok.includes(x.nama.toLowerCase()));
      if (a) a.warga_id = w.id; else db.anggota.push({ id: idBaru(), warga_id: w.id, nama, grup: grup_ronda, is_ketua: false, catatan: '', aktif: true, urutan: 99 });
    }
    return w.id;
  };

  const RPC = {
    simpan_warga({ p }) { wajib(...KELOLA); return simpanWarga(p); },
    impor_warga({ p_baris }) { wajib(...KELOLA); p_baris.forEach(simpanWarga); catat('Impor', 'Data Warga', `Impor Excel/CSV: ${p_baris.length} rumah disimpan`); return p_baris.length; },
    hapus_warga({ p_id }) {
      wajib(...KELOLA); const w = cari('warga', p_id);
      if (db.ipl.some((i) => i.warga_id === p_id)) gagal(`Rumah ${w.no_rumah} punya riwayat pembayaran IPL. Ubah statusnya menjadi Kosong atau Pindah, jangan dihapus.`);
      for (const a of db.anggota) if (a.warga_id === p_id) Object.assign(a, { aktif: false, is_ketua: false, warga_id: null });
      buang('warga', p_id); catat('Hapus', 'Data Warga', `Rumah ${w.no_rumah} — ${w.nama} (${w.status})`);
    },
    bayar_ipl({ p_warga_id, p_bulan, p_tanggal, p_metode = 'Tunai', p_catatan = '' }) {
      wajib(...KELOLA); cekBuku(p_tanggal); const w = cari('warga', p_warga_id), s = db.settings, bulan = [...new Set(p_bulan)].sort();
      if (w.status !== 'Aktif') gagal(`Rumah ${w.no_rumah} berstatus ${w.status} sehingga tidak ditagih IPL.`);
      if (!bulan.length) gagal('Pilih minimal satu bulan.'); if (bulan.length > 24) gagal('Maksimal 24 bulan per transaksi.');
      const no_kuitansi = `IPL-${p_tanggal.slice(0, 7).replace('-', '')}-${String(++db.noKuitansi).padStart(5, '0')}`;
      for (const b of bulan) {
        if (b < w.mulai_ipl || b < s.periode_mulai) gagal(`Rumah ${w.no_rumah} belum wajib IPL pada bulan ${b}.`);
        if (db.ipl.some((i) => i.warga_id === w.id && i.bulan === b)) gagal(`IPL ${w.no_rumah} bulan ${b} sudah lunas.`);
        db.ipl.push({ id: idBaru(), no_kuitansi, warga_id: w.id, no_rumah: w.no_rumah, nama: w.nama, bulan: b, tanggal_bayar: p_tanggal, nominal: s.ipl_kas + s.ipl_sampah + s.ipl_rukem, kas: s.ipl_kas, sampah: s.ipl_sampah, rukem: s.ipl_rukem, metode: p_metode, catatan: p_catatan, dicatat_oleh: oleh() });
      }
      catat('Tambah', 'IPL', `IPL ${w.no_rumah} ${w.nama} bulan ${bulan.join(', ')}: Belum lunas → Lunas, total ${rp(s.ipl_total * bulan.length)} (${no_kuitansi})`);
      return no_kuitansi;
    },
    batal_ipl({ p_ids, p_alasan }) {
      wajib(...KELOLA); if (!teks(p_alasan)) gagal('Alasan pembatalan wajib diisi.');
      for (const id of p_ids) { const i = cari('ipl', id); cekBuku(i.tanggal_bayar); buang('ipl', id); catat('Hapus', 'IPL', `IPL ${i.no_rumah} ${i.nama} bulan ${i.bulan}: Lunas ${rp(i.nominal)} → Dibatalkan (${i.no_kuitansi}). Alasan: ${teks(p_alasan)}`); }
    },
    simpan_transaksi({ p }) {
      wajib(...KELOLA); cekBuku(p.tanggal); if (!teks(p.keterangan)) gagal('Keterangan wajib diisi.'); if (!(p.jumlah > 0)) gagal('Jumlah harus lebih dari 0.');
      const isi = { tanggal: p.tanggal, jenis: p.jenis, kantong: p.kantong, kategori: p.kategori || 'Lainnya', keterangan: teks(p.keterangan), jumlah: p.jumlah };
      if (!p.id) { const t = { id: idBaru(), ...isi, kewajiban_id: null, dicatat_oleh: oleh() }; db.transaksi.push(t); catat('Tambah', 'Keuangan', `${t.jenis === 'masuk' ? 'Pemasukan' : 'Pengeluaran'} ${rp(t.jumlah)} dari/ke ${KANTONG[t.kantong].nama} tanggal ${t.tanggal}: ${t.keterangan}`); return t.id; }
      const t = cari('transaksi', p.id); if (t.kewajiban_id) gagal('Transaksi ini berasal dari Kewajiban Rutin. Batalkan dari panel Kewajiban.'); cekBuku(t.tanggal);
      const lama = { ...t }; Object.assign(t, isi); const d = beda(lama, t, { tanggal: 'Tanggal', jenis: 'Jenis', kantong: 'Kantong', kategori: 'Kategori', keterangan: 'Keterangan', jumlah: '$Jumlah' });
      if (d) catat('Ubah', 'Keuangan', `Transaksi "${lama.keterangan}" — ${d}`); return t.id;
    },
    hapus_transaksi({ p_id }) {
      wajib(...KELOLA); const t = cari('transaksi', p_id); if (t.kewajiban_id) gagal('Transaksi ini berasal dari Kewajiban Rutin. Batalkan dari panel Kewajiban.');
      cekBuku(t.tanggal); buang('transaksi', p_id); catat('Hapus', 'Keuangan', `${t.jenis === 'masuk' ? 'Pemasukan' : 'Pengeluaran'} ${rp(t.jumlah)} (${KANTONG[t.kantong].nama}) tanggal ${t.tanggal}: ${t.keterangan}`);
    },
    bayar_kewajiban({ p_jenis, p_bulan, p_tanggal, p_jumlah = null, p_nama = null }) {
      wajib(...KELOLA); cekBuku(p_tanggal); const s = db.settings;
      if (p_bulan < s.periode_mulai) gagal('Bulan sebelum periode pembukuan.');
      if (db.kewajiban.some((k) => k.jenis === p_jenis && k.bulan === p_bulan)) gagal(`Kewajiban ini sudah dibayar untuk bulan ${p_bulan}.`);
      const kantong = p_jenis === 'gaji' ? 'kas' : p_jenis, total = p_jenis === 'gaji' ? totalGaji(s) : p_jumlah ?? hitungSetoran(db, p_jenis, p_bulan).total;
      if (!(total > 0)) gagal(`Belum ada ${KANTONG[kantong].nama} yang perlu disetor untuk bulan ${p_bulan}.`);
      if (p_jenis !== 'gaji' && total > saldo(siapkan(db), kantong)) gagal(`Jumlah setoran melebihi saldo ${KANTONG[kantong].nama} (${rp(saldo(db, kantong))}).`);
      const k = { id: idBaru(), jenis: p_jenis, bulan: p_bulan, tanggal: p_tanggal, total, dicatat_oleh: oleh() }; db.kewajiban.push(k);
      const label = { gaji: 'Gaji Keamanan', sampah: 'Setor Sampah', rukem: 'Setor Rukem' }[p_jenis];
      const baris = (keterangan, jumlah) => db.transaksi.push({ id: idBaru(), tanggal: p_tanggal, jenis: 'keluar', kantong, kategori: label, keterangan, jumlah, kewajiban_id: k.id, dicatat_oleh: oleh() });
      if (p_jenis === 'gaji' && p_nama?.length) { if (p_nama.length !== s.jumlah_petugas || p_nama.some((n) => !teks(n))) gagal(`Isi ${s.jumlah_petugas} nama petugas.`); p_nama.forEach((n) => baris(`Gaji petugas keamanan ${p_bulan} — ${teks(n)}`, s.gaji_per_orang)); }
      else baris(p_jenis === 'gaji' ? `Gaji petugas keamanan ${p_bulan} (${s.jumlah_petugas} orang)` : `${label === 'Setor Sampah' ? 'Setor sampah' : label} bulan ${p_bulan}`, total);
      catat('Tambah', 'Kewajiban Rutin', `${label} bulan ${p_bulan}: Belum dibayar → Lunas ${rp(total)}`); return k.id;
    },
    batal_kewajiban({ p_id }) {
      wajib(...KELOLA); const k = cari('kewajiban', p_id); cekBuku(k.tanggal); buang('kewajiban', p_id); db.transaksi = db.transaksi.filter((t) => t.kewajiban_id !== p_id);
      catat('Hapus', 'Kewajiban Rutin', `${{ gaji: 'Gaji Keamanan', sampah: 'Setor Sampah', rukem: 'Setor Rukem' }[k.jenis]} bulan ${k.bulan}: Lunas ${rp(k.total)} → Dibatalkan`);
    },
    tutup_buku({ p_bulan }) {
      wajib(...KELOLA); cekBuku(p_bulan + '-01'); if (p_bulan > bulanDari(hariIni)) gagal(`Bulan ${p_bulan} belum berjalan.`);
      siapkan(db); const s = Object.fromEntries(Object.keys(KANTONG).map((k) => [k, saldo(db, k, akhirBulan(p_bulan))]));
      db.tutup_buku.push({ bulan: p_bulan, saldo: s, ditutup_oleh: oleh(), ditutup_pada: new Date().toISOString() });
      catat('Tutup Buku', 'Tutup Buku', `Buku ${p_bulan}: Terbuka → Ditutup. Saldo Kas ${rp(s.kas)}, Sampah ${rp(s.sampah)}, Rukem ${rp(s.rukem)}, Ronda ${rp(s.ronda)}`);
    },
    buka_buku({ p_bulan, p_alasan }) {
      wajib('master_admin'); if (!teks(p_alasan)) gagal('Alasan membuka buku wajib diisi.'); if (!db.tutup_buku.some((t) => t.bulan === p_bulan)) gagal(`Buku bulan ${p_bulan} tidak sedang ditutup.`);
      db.tutup_buku = db.tutup_buku.filter((t) => t.bulan !== p_bulan); catat('Buka Buku', 'Tutup Buku', `Buku ${p_bulan}: Ditutup → Terbuka. Alasan: ${teks(p_alasan)}`);
    },
    simpan_anggota({ p }) {
      wajib(...KELOLA); const nama = teks(p.nama), warga_id = p.warga_id || null; if (!nama) gagal('Nama anggota wajib diisi.');
      if (warga_id && db.anggota.some((a) => a.warga_id === warga_id && a.id !== p.id)) gagal('Rumah tersebut sudah terhubung ke anggota ronda lain.');
      if (p.is_ketua) for (const a of db.anggota) if (a.grup === p.grup && a.id !== p.id) a.is_ketua = false;
      const isi = { nama, grup: p.grup, is_ketua: !!p.is_ketua, catatan: teks(p.catatan), warga_id, aktif: true }; let a;
      if (p.id) {
        a = cari('anggota', p.id); const lama = { ...a }; Object.assign(a, isi);
        if (lama.warga_id && lama.warga_id !== warga_id) { const w = db.warga.find((x) => x.id === lama.warga_id); if (w) w.grup_ronda = null; }
        const d = [beda(lama, a, { nama: 'Nama', grup: 'Group', is_ketua: 'Ketua', catatan: 'Catatan', aktif: 'Aktif' }), lama.warga_id !== warga_id && 'Tautan rumah diperbarui'].filter(Boolean).join('; ');
        if (d) catat('Ubah', 'Ronda', `Anggota ronda ${lama.nama} — ${d}`);
      } else { db.anggota.push(a = { id: idBaru(), ...isi, urutan: 99 }); catat('Tambah', 'Ronda', `Anggota ronda ${nama} — Group ${p.grup}${p.is_ketua ? ' (Ketua)' : ''}`); }
      if (warga_id) cari('warga', warga_id).grup_ronda = p.grup; return a.id;
    },
    hapus_anggota({ p_id }) {
      wajib(...KELOLA); const a = cari('anggota', p_id), w = db.warga.find((x) => x.id === a.warga_id); if (w) w.grup_ronda = null;
      if (db.absensi.some((x) => x.anggota_id === p_id)) Object.assign(a, { aktif: false, is_ketua: false }); else buang('anggota', p_id);
      catat('Hapus', 'Ronda', `Anggota ronda ${a.nama} dikeluarkan dari Group ${a.grup}`);
    },
    simpan_absensi({ p_tanggal, p_baris }) {
      wajib('master_admin', 'ketua_ronda'); if (hariKe(p_tanggal) !== 0) gagal('Tanggal ronda harus hari Minggu.'); if (p_tanggal < JANGKAR_RONDA) gagal('Jadwal ronda dimulai 27 Desember 2026.');
      if (p_tanggal > tambahHari(hariIni, 1)) gagal('Absensi baru bisa diisi mulai Sabtu malam sebelum ronda.');
      const g = grupPada(p_tanggal), log = [];
      for (const b of p_baris) {
        if (!STATUS_RONDA.includes(b.status)) gagal('Status absensi tidak dikenal.');
        const a = cari('anggota', b.anggota_id, 'Anggota ronda tidak ditemukan.'); let r = db.absensi.find((x) => x.tanggal === p_tanggal && x.anggota_id === a.id); const lama = r?.status, catatan = teks(b.catatan);
        if (!r && a.grup !== g) gagal(`${a.nama} bukan anggota Group ${g} yang bertugas.`);
        if (r && lama === b.status && r.catatan === catatan) continue;
        if (lama === 'Kompensasi' && b.status !== 'Kompensasi') {
          const s = db.setoran.find((x) => x.absensi_id === r.id); if (s?.status === DITERIMA) gagal(`Kompensasi ${a.nama} sudah diterima Bendahara. Minta Bendahara membatalkan konfirmasi terlebih dahulu.`); if (s) buang('setoran', s.id);
        }
        if (r) Object.assign(r, { status: b.status, catatan, dicatat_oleh: oleh() }); else db.absensi.push(r = { id: idBaru(), tanggal: p_tanggal, anggota_id: a.id, nama: a.nama, grup: g, status: b.status, catatan, dicatat_oleh: oleh() });
        const titip = b.status === 'Kompensasi' && lama !== 'Kompensasi';
        if (titip) db.setoran.push({ id: idBaru(), absensi_id: r.id, tanggal_ronda: p_tanggal, nama: a.nama, grup: g, nominal: db.settings.kompensasi_ronda, status: TITIP, tanggal_terima: null, diterima_oleh: '' });
        log.push(`${a.nama}: ${lama || '(kosong)'} → ${b.status}${titip ? ` (${rp(db.settings.kompensasi_ronda)} ${TITIP})` : ''}`);
      }
      if (log.length) catat('Absensi', 'Ronda', `Ronda ${p_tanggal} Group ${g} — ${log.join('; ')}`);
    },
    konfirmasi_setoran({ p_ids, p_tanggal }) {
      wajib(...KELOLA); cekBuku(p_tanggal); const s = db.setoran.filter((x) => p_ids.includes(x.id) && x.status === TITIP); if (!s.length) gagal('Setoran sudah dikonfirmasi atau tidak ditemukan.');
      s.forEach((x) => Object.assign(x, { status: DITERIMA, tanggal_terima: p_tanggal, diterima_oleh: oleh() }));
      catat('Konfirmasi', 'Ronda', `Kompensasi ronda ${s.map((x) => `${x.nama} (${x.tanggal_ronda})`).join(', ')}: ${TITIP} → ${DITERIMA}, ${rp(s.reduce((a, x) => a + x.nominal, 0))} masuk Kas Khusus Ronda`); return s.length;
    },
    batal_konfirmasi_setoran({ p_id }) {
      wajib(...KELOLA); const s = cari('setoran', p_id); if (s.status !== DITERIMA) gagal('Setoran belum dikonfirmasi.'); cekBuku(s.tanggal_terima);
      Object.assign(s, { status: TITIP, tanggal_terima: null, diterima_oleh: '' }); catat('Batal Konfirmasi', 'Ronda', `Kompensasi ronda ${s.nama} (${s.tanggal_ronda}) ${rp(s.nominal)}: ${DITERIMA} → ${TITIP}`);
    },
    simpan_kegiatan({ p }) {
      wajib(...KELOLA); if (!teks(p.judul) || !p.tanggal) gagal('Judul dan tanggal wajib diisi.');
      const isi = { judul: teks(p.judul), tanggal: p.tanggal, lokasi: teks(p.lokasi), keterangan: teks(p.keterangan), estimasi: p.estimasi || 0, realisasi: p.realisasi || 0 };
      if (!p.id) { db.kegiatan.push({ id: idBaru(), ...isi }); return catat('Tambah', 'Kegiatan', `Kegiatan "${isi.judul}" tanggal ${isi.tanggal}, estimasi ${rp(isi.estimasi)}`); }
      const k = cari('kegiatan', p.id), d = beda(k, isi, { judul: 'Judul', tanggal: 'Tanggal', lokasi: 'Lokasi', keterangan: 'Keterangan', estimasi: '$Estimasi', realisasi: '$Realisasi' });
      if (d) catat('Ubah', 'Kegiatan', `Kegiatan "${k.judul}" — ${d}`); Object.assign(k, isi);
    },
    hapus_kegiatan({ p_id }) { wajib(...KELOLA); const k = cari('kegiatan', p_id); buang('kegiatan', p_id); catat('Hapus', 'Kegiatan', `Kegiatan "${k.judul}" tanggal ${k.tanggal}`); },
    simpan_video({ p }) {
      wajib('master_admin'); if (!teks(p.judul) || !p.tanggal) gagal('Judul dan tanggal wajib diisi.'); if (!/^[\w-]{11}$/.test(p.youtube_id || '')) gagal('Link YouTube tidak valid.');
      const isi = { judul: teks(p.judul), tanggal: p.tanggal, deskripsi: teks(p.deskripsi), youtube_id: p.youtube_id };
      if (!p.id) { db.video.push({ id: idBaru(), ...isi }); return catat('Tambah', 'Dokumentasi Video', `Video "${isi.judul}" (${isi.youtube_id})`); }
      const v = cari('video', p.id), d = beda(v, isi, { judul: 'Judul', tanggal: 'Tanggal', deskripsi: 'Deskripsi', youtube_id: 'Video' }); if (d) catat('Ubah', 'Dokumentasi Video', `Video "${v.judul}" — ${d}`); Object.assign(v, isi);
    },
    hapus_video({ p_id }) { wajib('master_admin'); const v = cari('video', p_id); buang('video', p_id); catat('Hapus', 'Dokumentasi Video', `Video "${v.judul}" (${v.youtube_id})`); },
    simpan_pengaturan({ p }) {
      wajib(...KELOLA); const lama = { ...db.settings }, ubah = Object.keys(p).filter((k) => p[k] !== lama[k]), s = { ...lama, ...p };
      if (sesi.peran === 'bendahara' && ubah.some((k) => !/^(bank_|saldo_awal_|wa_bendahara|qris_statis)/.test(k))) gagal('Pengaturan ini hanya bisa diubah Master Admin.');
      if (ubah.some((k) => k.startsWith('saldo_awal_')) && db.tutup_buku.length) gagal('Saldo awal terkunci karena sudah ada buku yang ditutup. Master Admin perlu membuka buku terlebih dahulu.');
      if (s.ipl_kas + s.ipl_sampah + s.ipl_rukem !== s.ipl_total) gagal('Jumlah pecahan Kas + Sampah + Rukem harus sama dengan total IPL.');
      if (s.tgl_mulai_bayar < 1 || s.tgl_jatuh_tempo > 28 || s.tgl_mulai_bayar > s.tgl_jatuh_tempo) gagal('Tanggal bayar harus 1–28 dan tanggal mulai tidak melewati jatuh tempo.');
      if (s.jumlah_petugas < 1 || s.jumlah_petugas > 20 || s.gaji_per_orang < 1) gagal('Jumlah petugas harus 1–20 dan gaji lebih dari 0.');
      const d = beda(lama, s, { kop_nama: 'Kop baris 1', kop_blok: 'Kop baris 2', kop_alamat: 'Kop alamat', nama_ketua_rt: 'Nama Ketua RT', nama_bendahara: 'Nama Bendahara', nama_ketua_ronda: 'Nama Ketua Ronda', ipl_total: '$IPL total', ipl_kas: '$Porsi Kas', ipl_sampah: '$Porsi Sampah', ipl_rukem: '$Porsi Rukem', kompensasi_ronda: '$Kompensasi ronda', jumlah_petugas: 'Jumlah petugas', gaji_per_orang: '$Gaji per petugas', tgl_mulai_bayar: 'Tanggal mulai bayar', tgl_jatuh_tempo: 'Tanggal jatuh tempo', bank_nama: 'Bank', bank_rekening: 'No. rekening', bank_atas_nama: 'Atas nama', wa_bendahara: 'WA Bendahara', qris_statis: 'String QRIS', saldo_awal_kas: '$Saldo awal Kas Murni', saldo_awal_sampah: '$Saldo awal Sampah', saldo_awal_rukem: '$Saldo awal Rukem', saldo_awal_ronda: '$Saldo awal Kas Ronda' });
      db.settings = s; if (d) catat('Ubah', 'Pengaturan', d);
    },
    ganti_pin({ p_pin }) { wajib(...KELOLA); if (!/^\d{6}$/.test(p_pin)) gagal('PIN harus 6 angka.'); if (p_pin === '123456') gagal('Gunakan PIN selain 123456.'); db.pin = p_pin; catat('Ubah', 'Keamanan', 'PIN Warga diganti; semua sesi warga diakhiri'); },
    admin_simpan_staff({ p_username, p_nama, p_peran, p_password }) {
      wajib('master_admin'); const u = teks(p_username).toLowerCase(); if (!/^[a-z0-9._-]{3,30}$/.test(u)) gagal('Username 3–30 karakter: huruf kecil, angka, titik, strip.'); if ((p_password || '').length < 8) gagal('Password minimal 8 karakter.');
      const a = db.staff.find((x) => x.username === u); if (a?.peran === 'master_admin' && a.username !== sesi.username) gagal('Akun Master Admin lain tidak bisa diubah dari sini.');
      if (a?.username === sesi.username && p_peran !== 'master_admin') gagal('Peran akun sendiri tidak bisa diturunkan.'); if (!a && !['bendahara', 'ketua_ronda'].includes(p_peran)) gagal('Hanya akun Bendahara dan Ketua Ronda yang bisa dibuat dari aplikasi.');
      const isi = { username: u, nama: teks(p_nama), peran: p_peran, password: p_password, aktif: true }; a ? Object.assign(a, isi) : db.staff.push(isi);
      catat(a ? 'Ubah' : 'Tambah', 'Keamanan', `Akun ${u} (${LABEL_PERAN[p_peran]}): ${a ? 'password disetel ulang' : 'dibuat'}`);
    },
    admin_status_staff({ p_username, p_aktif }) { wajib('master_admin'); const a = db.staff.find((x) => x.username === p_username) || gagal('Akun tidak ditemukan.'); if (a.peran === 'master_admin') gagal('Akun Master Admin tidak bisa dinonaktifkan.'); catat('Ubah', 'Keamanan', `Akun ${a.username}: ${a.aktif ? 'Aktif' : 'Nonaktif'} → ${p_aktif ? 'Aktif' : 'Nonaktif'}`); a.aktif = p_aktif; },
  };

  return {
    online: false, hariIni: () => hariIni,
    async rpc(nama, args) {
      const cadangan = JSON.stringify(db, (k, v) => k === 'peta' || k === 'buku' ? undefined : v);
      try { const h = RPC[nama](args); delete db.peta; delete db.buku; simpan(); return h; } catch (e) { db = JSON.parse(cadangan); throw e; }
    },
    async data() {
      if (!sesi) return { ok: false };
      const d = structuredClone(db), penuh = sesi.peran !== 'ketua_ronda', pengurus = KELOLA.includes(sesi.peran);
      delete d.pin; delete d.audit;
      if (!pengurus) d.warga.forEach((w) => delete w.no_hp);
      if (!penuh) for (const k of ['warga', 'ipl', 'transaksi', 'kewajiban', 'tutup_buku', 'kegiatan', 'video']) d[k] = [];
      d.staff = sesi.peran === 'master_admin' ? d.staff.map(({ password, ...s }) => s) : [];
      return { ...d, ok: true, peran: sesi.peran, nama: sesi.nama, pin_bawaan: pengurus && db.pin === '123456' };
    },
    async audit(sebelum, batas) { return db.audit.filter((a) => (!sebelum || a.id < sebelum) && (sesi.peran !== 'ketua_ronda' || a.modul === 'Ronda')).reverse().slice(0, batas); },
    async masukPin(pin) { if (pin !== db.pin) gagal('PIN salah. Tanyakan PIN terbaru kepada pengurus.'); setSesi({ peran: 'warga', nama: '' }); },
    async masukStaff(user, password) { const u = user.trim().toLowerCase().split('@')[0], a = db.staff.find((x) => x.username === u && x.password === password && x.aktif) || gagal('Username atau password salah.'); setSesi({ peran: a.peran, nama: a.nama, username: a.username }); },
    async keluar() { setSesi(null); },
    async reset() { await seed(); },
  };
}
