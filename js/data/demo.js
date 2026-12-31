// Backend lokal dengan aturan yang sama seperti RPC di supabase/schema.sql. Dipakai dua kali:
// Mode Preview (tersimpan di localStorage) dan Mode Uji Coba (tersimpan di sessionStorage tab itu, lihat views/uji.js).
import { hariIniWIB, namaBulan, kini, pukulWIB, tambahHari, tambahBulan, bulanDari, akhirBulan, hariKe, rp, tgl, alamat, alamatNama, sebutWarga, kunciRumah, uraiRumah } from '../lib/util.js?v=20261231-10';
import { HURUF, KANTONG, LABEL_PERAN, TITIP, DITERIMA, JANGKAR_RONDA, STATUS_RONDA, infoWarga, bulanTutup, malamRonda, grupPada, hitungMulaiIpl, HUNIAN, labelHunian, saldo, siapkan, TAGIHAN, JENIS_TAGIHAN, tanggalSaldoBersih, tautkanRonda, lengkapiRonda, lengkapiIpl, rincianPada, tarifIpl, jumlahTarif, porsiPos, totalPos, BATAS_IPL, IZIN, izinAkun, pesertaRonda, jadwalPada, daftarGrup, jepitMulai, mulaiOtomatis, liburPada, malamTunda, malamNonaktif, jadwalIkut, batalkanLibur, akhirJadwal, slotMulai, namaHari, mundurTeks, batasTeks, jamTeks, sebabLibur, ALASAN_LIBUR, MAKS_KET_LIBUR, MAKS_ALASAN_BEBAS, porsiKas } from '../lib/logic.js?v=20261231-10';
import { namaTema } from '../lib/tema.js?v=20261231-10';
import { MAKS_SAPAAN, rapiSapaan } from '../lib/sapaan.js?v=20261231-10';
import { ringkasPortal, isiTahun, tahunBerjalan } from '../lib/tahun.js?v=20261231-10';
import { KERANGKA, rapiHp, hpAman } from '../lib/struktur.js?v=20261231-10';
import { PENGELOLA_PBB, MAKS_PDF } from '../lib/pbb.js?v=20261231-10';
import { MAKS_NOTA } from '../lib/nota.js?v=20261231-10';
import { FOTO_BAWAAN, rapiTautanFoto } from '../lib/dokumentasi.js?v=20261231-10';
import { akhirDari, salinDalam } from '../lib/lawas.js?v=20261231-10';

const KUNCI = 'kb7c_demo_v5', KUNCI_SESI = 'kb7c_demo_sesi', SIMULASI = '2027-03-12';
const gagal = (m) => { throw new Error(m); };
const teks = (v) => String(v ?? '').trim();
const idBaru = () => crypto.randomUUID?.() ?? 'id-' + Date.now().toString(36) + Math.random().toString(36).slice(2);

/** uji = { db, sesi, hariIni, simpan }: salinan data untuk Mode Uji Coba. simpan(db) dipanggil setiap kali datanya berubah. */
export async function buat(uji) {
  // Pembukuan baru mulai Januari 2027, jadi preview memakai tanggal simulasi sampai tanggal itu terlewati.
  const hariIni = uji?.hariIni || (() => { const nyata = hariIniWIB(); return nyata > SIMULASI ? nyata : SIMULASI; });
  let db = uji?.db || null;
  if (!uji) try { db = JSON.parse(localStorage.getItem(KUNCI)); } catch { /* data rusak: buat ulang */ }
  const simpan = () => uji ? uji.simpan(db) : localStorage.setItem(KUNCI, JSON.stringify(db));
  const seed = async () => { db = (await import('../demo/seed.js?v=20261231-10')).buatSeed(hariIni()); simpan(); };
  if (!db?.settings) await seed(); lengkapiIpl(lengkapiRonda(db));
  // Padanan migrasi-ipl-rata-status-hunian.sql untuk salinan data yang dibuat sebelum migrasi itu.
  // Sekali saja (sakelarnya belum ada), supaya bulan yang dipilih manual tidak ditimpa saat halaman dimuat ulang.
  for (const w of db.warga) if (!w.status_hunian) w.status_hunian = 'milik_sendiri';
  if (db.settings.hapus_warga_rt === undefined) { for (const w of db.warga) if (w.status === 'Aktif') w.mulai_ipl = jepitMulai(w.tanggal_masuk >= '2027-02-01' ? hitungMulaiIpl(w.tanggal_masuk) : '', db); db.settings = { ...db.settings, hapus_warga_rt: true }; }
  const isiStruktur = async () => { db.settings = { ...FOTO_BAWAAN, tema_warna: 'biru', sapaan_aktif: false, sapaan_teks: '', tanggal_saldo_awal: '2026-12-31', saldo_bersih_pada: '', ...db.settings }; if (!db.struktur) db.struktur = (await import('../demo/seed.js?v=20261231-10')).contohStruktur();
    // Padanan migrasi-ronda-info-struktur-tertaut.sql.
    for (const w of db.warga) if (w.alasan_bebas_ronda == null) w.alasan_bebas_ronda = ''; for (const x of db.struktur) if (!x.warga_id) x.warga_id = null; }; await isiStruktur();

  // Berkas PDF hanya di memori. Setelah halaman dimuat ulang berkasnya hilang, jadi dokumennya kembali ke contoh; null = sudah dihapus.
  const berkas = new Map(), nota = new Map(), notaHilang = new Set();
  const contohPbb = async () => {
    if (db.dokumen_pbb === null) return;
    const { contohPdf, NAMA_CONTOH } = await import('../demo/contoh-pbb.js?v=20261231-10'), f = contohPdf(), file_path = '00000000-0000-4000-8000-000000000000.pdf'; berkas.set(file_path, f);
    db.dokumen_pbb = { file_path, file_name: NAMA_CONTOH, file_size: f.size, judul: '', catatan: 'Dokumen contoh. Semua nama dan nomornya fiktif.', updated_at: kini().toISOString(), updated_by: '' };
  }; await contohPbb();

  // Padanan penyalinan pengecualian aturan lama di migrasi-ipl-tidak-wajib.sql. Sekali saja, saat tandanya belum ada.
  const isiTanda = () => {
    if (db.ipl_tidak_wajib) return; db.ipl_tidak_wajib = [];
    for (const w of db.warga) for (let b = BATAS_IPL; b < (w.status === 'Aktif' ? w.mulai_ipl : '2028-01'); b = tambahBulan(b, 1)) if (!db.ipl.some((i) => i.warga_id === w.id && i.bulan === b && !i.dibatalkan_pada))
      db.ipl_tidak_wajib.push({ warga_id: w.id, bulan: b, keterangan: w.status === 'Kosong' ? 'Rumah kosong' : w.status === 'Pindah' ? 'Sudah pindah' : 'Belum menempati rumah', dicatat_oleh: 'Sistem', dibuat_pada: kini().toISOString(), diubah_oleh: '', diubah_pada: null });
    for (const a of db.staff || []) if (a.peran === 'bendahara' && a.permissions && !a.permissions.includes('ipl_tidak_wajib')) a.permissions = IZIN.map(([k]) => k).filter((k) => k === 'ipl_tidak_wajib' || a.permissions.includes(k));
  }; isiTanda();
  const tandaDari = (id, bulan) => db.ipl_tidak_wajib.find((t) => t.warga_id === id && t.bulan === bulan);

  if (!db.catatan_pengurus) db.catatan_pengurus = [];   // tidak pernah ikut lengkap(), sama seperti di server

  let sesi = uji?.sesi || null; if (!uji) try { sesi = JSON.parse(sessionStorage.getItem(KUNCI_SESI)); } catch { /* abaikan */ }
  const setSesi = (s) => { sesi = s; if (uji) return; s ? sessionStorage.setItem(KUNCI_SESI, JSON.stringify(s)) : sessionStorage.removeItem(KUNCI_SESI); };
  // Akun dibaca langsung dari db supaya perubahan izin langsung berlaku, seperti di database.
  const akun = () => ({ ...db.staff.find((a) => a.username === sesi?.username && a.peran === sesi?.peran), peran: sesi?.peran });
  const oleh = () => akun().jabatan || LABEL_PERAN[sesi?.peran] || '';
  const tolak = () => gagal(`Akun ${oleh()} tidak berhak melakukan aksi ini.`);
  /** Padanan privat.wajib (tipe) dan privat.wajib_izin (centang). */
  const wajib = (...p) => { if (!sesi || !p.includes(sesi.peran)) tolak(); };
  const wajibIzin = (k) => { if (!sesi || !izinAkun(akun()).includes(k)) tolak(); };
  const wajibNota = () => { if (!sesi || !izinAkun(akun()).some((k) => k === 'keuangan_ipl' || k === 'kas_ronda')) tolak(); };
  const rapiIzin = (p) => { const h = IZIN.map(([k]) => k).filter((k) => p?.includes(k)); if (!p?.length) gagal('Pilih minimal satu izin.'); if (p.some((k) => !h.includes(k))) gagal('Izin tidak dikenal.'); return h; };
  const labelIzin = (p) => IZIN.filter(([k]) => p.includes(k)).map(([, , , l]) => l).join(', ');
  const rapiJabatan = (x) => { const j = teks(x).replace(/\s+/g, ' '); if (j.length < 2 || j.length > 40) gagal('Jabatan wajib diisi, 2–40 huruf.'); if (/^((master|super)[ _-]?)?(admin|administrator)$|^(sistem|warga)$/i.test(j)) gagal(`Jabatan "${j}" tidak bisa dipakai. Master Admin hanya satu.`); return j; };
  const cariAkun = (u) => db.staff.find((x) => x.username === u) || gagal('Akun tidak ditemukan.');
  const catat = (aksi, modul, ringkasan) => db.audit.push({ id: (akhirDari(db.audit)?.id || 0) + 1, waktu: kini().toISOString(), pelaku: oleh(), pelaku_nama: sesi.nama, aksi, modul, ringkasan });
  const beda = (a, b, label) => Object.entries(label).filter(([k]) => String(a[k] ?? '') !== String(b[k] ?? '')).map(([k, l]) => {
    const f = (v) => l[0] === '$' ? rp(v) : teks(v) || '(kosong)'; return `${l.replace('$', '')}: ${f(a[k])} → ${f(b[k])}`; }).join('; ');
  /** Padanan privat.cek_buku dan privat.cek_tanggal. Kas Ronda berjalan sejak 27 Desember 2026, sebelum pembukuan Kas Blok C. */
  const cekBuku = (t, kantong) => {
    if (!t) gagal('Tanggal wajib diisi.'); const b = bulanDari(t);
    if (kantong === 'ronda' && t < JANGKAR_RONDA) gagal('Kas Ronda dimulai 27 Desember 2026.');
    if (kantong !== 'ronda' && b < db.settings.periode_mulai) gagal(`Tanggal sebelum periode pembukuan dimulai (${db.settings.periode_mulai}).`);
    if (db.tutup_buku.some((x) => x.bulan === b)) gagal(`Buku bulan ${b} sudah ditutup. Hanya Admin yang bisa membukanya kembali.`);
    const tutup = akhirDari(bulanTutup(db)); if (b < tutup) gagal(`Buku sudah ditutup sampai bulan ${tutup}, jadi bulan ${b} tidak bisa diubah lagi.`);
  };
  /** Padanan privat.batas_depan dan privat.cek_tanggal: sesudah tanggal Saldo Bersih dan paling jauh 12 bulan. Hanya untuk catatan baru. */
  const batasDepan = () => { const a = db.settings.periode_mulai + '-01', h = hariIni() < a ? a : hariIni(), b = tambahBulan(bulanDari(h), 12), z = akhirBulan(b), t = `${b}-${h.slice(8)}`; return z < t ? z : t; };
  const cekTanggal = (t, kantong) => { const a = tanggalSaldoBersih(db); if (kantong !== 'ronda' && t <= a) gagal(`Uang sampai tanggal ${a.split('-').reverse().join('-')} sudah termasuk Saldo Bersih. Pilih tanggal sesudahnya.`); if (t > batasDepan()) gagal(`Tanggal ${t.split('-').reverse().join('-')} terlalu jauh ke depan. Paling lambat ${batasDepan().split('-').reverse().join('-')}.`); };
  const tglID = (t) => t.split('-').reverse().join('-');
  const cari = (t, id, m) => db[t].find((x) => x.id === id) || gagal(m || 'Data tidak ditemukan.');
  const buang = (t, id) => { db[t] = db[t].filter((x) => x.id !== id); };
  /** Padanan privat.wajib_pengurus dan privat.catatan_milik. */
  const BULAN_CATATAN = /^20\d{2}-(0[1-9]|1[0-2])$/;
  const wajibPengurus = () => { if (!sesi || sesi.peran === 'warga' || akun().aktif === false) gagal('Sesi pengurus tidak valid. Silakan masuk kembali.'); };
  const catatanMilik = (id) => { wajibPengurus(); const c = cari('catatan_pengurus', id, 'Catatan tidak ditemukan. Mungkin sudah dihapus.'); if (c.dibuat_oleh !== sesi.username && sesi.peran !== 'master_admin') gagal('Hanya pembuat catatan dan Master Admin yang bisa mengubah catatan ini.'); return c; };
  const batalkan = (x) => Object.assign(x, { dibatalkan_pada: kini().toISOString(), dibatalkan_oleh: oleh() });
  const cekNota = (path) => { if (path && !nota.has(path)) gagal('Foto nota belum sampai di penyimpanan. Coba simpan lagi.'); return path || null; };
  /** Padanan pemicu sinkron_struktur, beserta alamat dan nomor yang dipakai simpan_struktur_pengurus. */
  const dataTertaut = (w) => ({ alamat: w.no_rumah ? alamat(w.no_rumah) : '', no_hp: hpAman(w.no_hp) });
  const sinkronStruktur = (w) => { for (const x of db.struktur) if (x.warga_id === w.id) Object.assign(x, dataTertaut(w)); };
  /** Padanan privat.tulis_warga: tidak pernah mengubah regu ronda. */
  const tulisWarga = (p) => {
    const asal = teks(p.no_rumah), no_rumah = kunciRumah(asal), nama = teks(p.nama), status = p.status || 'Aktif';
    if (asal && !uraiRumah(asal)) gagal(`Alamat "${asal}" tidak dikenali. Contoh: Blok C1, nomor 11.`);
    if (!nama && (status === 'Aktif' || !asal)) gagal(asal ? `Nama wajib diisi untuk rumah aktif (${alamat(no_rumah)}).` : 'Nama kepala keluarga wajib diisi.');
    if (no_rumah && db.warga.some((w) => kunciRumah(w.no_rumah) === no_rumah && w.id !== p.id)) gagal(`Rumah ${alamat(no_rumah)} sudah terdaftar.`);
    if (p.status_hunian && !HUNIAN[p.status_hunian]) gagal(`Status hunian tidak dikenal: ${p.status_hunian}`);
    const alasan = p.alasan_bebas_ronda == null ? null : teks(p.alasan_bebas_ronda).replace(/\s+/g, ' '); if (alasan?.length > MAKS_ALASAN_BEBAS) gagal('Alasan bebas ronda maksimal 100 huruf.');
    const simpanan = p.id && cari('warga', p.id, 'Data warga tidak ditemukan.'), masuk = p.tanggal_masuk || null, mulai_ipl = mulaiOtomatis(db, simpanan, masuk);
    const baru = { no_rumah: no_rumah || null, nama, no_hp: teks(p.no_hp) || null, status, wajib_ronda: p.wajib_ronda ?? db.warga.find((w) => w.id === p.id)?.wajib_ronda ?? true, status_hunian: p.status_hunian || db.warga.find((w) => w.id === p.id)?.status_hunian || 'milik_sendiri', tanggal_masuk: masuk, mulai_ipl };
    baru.alasan_bebas_ronda = baru.wajib_ronda ? '' : alasan ?? simpanan?.alasan_bebas_ronda ?? '';   // padanan pemicu rapikan_alasan_ronda
    if (!p.id) {
      const w = { id: idBaru(), ...baru }; db.warga.push(w);
      catat('Tambah', 'Data Warga', `Rumah ${alamat(no_rumah)} — ${nama || 'tanpa nama'} (${status}${w.status_hunian === 'kontrak' ? ', Kontrak' : ''}${w.wajib_ronda ? '' : ', Bebas Ronda'})`); return w.id;
    }
    const w = cari('warga', p.id), lama = { ...w }; Object.assign(w, baru);
    const ronda = (x) => x.wajib_ronda ? 'Wajib' : 'Bebas';
    const d = [beda({ ...lama, no_rumah: lama.no_rumah && alamat(lama.no_rumah), wajib_ronda: ronda(lama), status_hunian: labelHunian(lama) }, { ...w, no_rumah: no_rumah && alamat(no_rumah), wajib_ronda: ronda(w), status_hunian: labelHunian(w) }, { no_rumah: 'Alamat', nama: 'Nama', status: 'Status', status_hunian: 'Status hunian', wajib_ronda: 'Status ronda', tanggal_masuk: 'Tanggal masuk' }), (lama.no_hp || '') !== (w.no_hp || '') && 'No. HP diperbarui', !w.wajib_ronda && (lama.alasan_bebas_ronda || '') !== w.alasan_bebas_ronda && 'Alasan bebas ronda diperbarui'].filter(Boolean).join('; ');
    sinkronStruktur(w); if (d) catat('Ubah', 'Data Warga', `Rumah ${sebutWarga(lama)} — ${d}`);
    if (nama && lama.nama !== nama) for (const a of db.anggota) if (a.warga_id === w.id && a.nama === lama.nama) a.nama = nama;
    return w.id;
  };
  /** Padanan privat.tulis_poster. */
  const tulisPoster = (p) => {
    const t = (x, n) => String(x ?? '').slice(0, n), ttd = (x) => ({ aktif: !!x?.aktif, header: t(x?.header, 80), nama: t(x?.nama, 80), jabatan: t(x?.jabatan, 80) });
    if (p.logo && !/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(p.logo)) gagal('Format logo tidak didukung.'); if ((p.logo || '').length > 700000) gagal('Ukuran logo terlalu besar.');
    db.poster = { logo: p.logo || '', aturan: t(p.aturan, 2000), tempat_tanggal: t(p.tempat_tanggal, 80), rt: ttd(p.rt), keamanan: ttd(p.keamanan) };
  };
  /** Padanan privat.tautkan_ronda: simpan tautan nama yang pasangannya tunggal. */
  const simpanTautan = () => {
    tautkanRonda(db); let n = 0;
    for (const a of db.anggota) { if (a.aktif && !a.warga_id && a.warga) { a.warga_id = a.warga.id; n++; } delete a.warga; }
    if (n) catat('Tautkan', 'Ronda', `${n} anggota ronda ditautkan otomatis ke Data Warga berdasarkan nama`);
    for (const a of db.anggota) {
      const w = a.aktif && a.warga_id && db.warga.find((x) => x.id === a.warga_id); if (!w || pesertaRonda(w)) continue;
      catat('Keluarkan', 'Ronda', `Anggota ronda ${a.nama} dikeluarkan dari Group ${a.grup}${a.is_ketua ? ' (Ketua)' : ''}: ${w.status === 'Aktif' ? 'Bebas Ronda' : `rumah ${w.status}`} di Data Warga`); Object.assign(a, { aktif: false, is_ketua: false });
    }
  };

  // Padanan Pengaturan Ronda di server: privat.wajib_ronda_aktif, privat.bekukan_jadwal, dan absensi terakhir.
  const wajibAktif = () => { if (!db.ronda.ronda_aktif) gagal('Ronda sedang dinonaktifkan oleh Master Admin. Data lama hanya bisa dibaca.'); };
  const absenAkhir = () => akhirDari(db.absensi.map((a) => a.tanggal).sort());
  const cekLiburSetelah = (mulai) => { if (db.jadwal.some((j) => j.libur.some((l) => l.tanggal >= mulai))) gagal('Ada malam ronda yang ditiadakan pada atau setelah tanggal mulai. Pilih tanggal mulai setelahnya, atau batalkan penundaannya dulu.'); };
  const bekukanJadwal = (mulai) => {
    db.jadwal = db.jadwal.filter((j) => j.mulai < mulai); const susunan = db.anggota.filter((a) => a.aktif).map((a) => ({ id: a.id, grup: a.grup, ketua: a.is_ketua, urutan: a.urutan }));
    db.jadwal.forEach((j, i, d) => { if (!j.susunan) j.susunan = salinDalam(susunan); j.libur.forEach((l) => { l.jadwal_ikut = Math.min(l.jadwal_ikut, d.length - 1 - i); }); });   // jadwal baru tidak ikut maju bila penundaan lama dibatalkan
  };
  const rapiHari = (h) => h.length === 7 ? 'setiap hari' : h.map((x) => namaHari([x])).join(', ');
  const tambahSetoran = (x, nominal) => db.setoran.push({ id: idBaru(), absensi_id: x.id, tanggal_ronda: x.tanggal, nama: x.nama, grup: x.grup, nominal, status: TITIP, tanggal_terima: null, diterima_oleh: '' });
  /** Padanan privat.tulis_absensi. */
  const tulisAbsensi = (tanggal, baris, umum, pencatat, pengurus) => {
    wajibAktif(); if (!tanggal || tanggal < JANGKAR_RONDA) gagal('Jadwal ronda dimulai 27 Desember 2026.');
    if (malamNonaktif(db, tanggal)) gagal(`Ronda dinonaktifkan pada ${tglID(tanggal)}, jadi malam itu tidak punya absensi.`);
    umum = umum == null ? null : teks(umum); if (umum?.length > 1000) gagal('Catatan umum maksimal 1000 huruf.');
    const libur = liburPada(db, tanggal); if (libur) gagal(`Ronda ${tglID(tanggal)} ditiadakan (${sebabLibur(libur)}), jadi absensinya terkunci.`);
    if (!grupPada(db, tanggal)) gagal('Tidak ada jadwal ronda pada tanggal ini.');
    const g = grupPada(db, tanggal), susunan = jadwalPada(db, tanggal).susunan, bertugas = (a) => susunan ? susunan.some((s) => s.id === a.id && s.grup === g) : a.grup === g, tarif = db.settings.kompensasi_ronda, log = [], bagi = !!malamRonda(db, tanggal).bagi_kompensasi || !db.setoran.some((s) => s.tanggal_ronda === tanggal); let ubah = false;
    for (const b of baris) {
      const catatan = teks(b.catatan); if (!STATUS_RONDA.includes(b.status)) gagal('Status absensi tidak dikenal.'); if (catatan.length > 200) gagal('Keterangan maksimal 200 huruf per orang.');
      const a = cari('anggota', b.anggota_id, 'Anggota ronda tidak ditemukan.'); let r = db.absensi.find((x) => x.tanggal === tanggal && x.anggota_id === a.id); const lama = r?.status;
      if (!r && !bertugas(a)) gagal(`${a.nama} bukan anggota Group ${g} yang bertugas.`);
      if (r && lama === b.status && r.catatan === catatan) continue;
      if (r && !pengurus) gagal(`Absensi ${a.nama} sudah dicatat oleh ${r.dicatat_oleh}. Perubahan hanya bisa dilakukan pengurus.`);
      if (r?.status_asal && b.status !== 'Kompensasi') gagal(`${a.nama} sudah membayar kompensasi susulan. Batalkan dulu Kompensasi Susulannya.`);
      if (b.status === 'Kompensasi' && ['Alfa', 'Sakit', 'Izin Kerja'].includes(lama) && tanggal < hariIni()) gagal(`Hari ronda ${tglID(tanggal)} sudah lewat. Pembayaran ${a.nama} dicatat lewat Catat Kompensasi Susulan, supaya jatah kopi malam itu tidak berubah.`);
      if ((b.status === 'Kompensasi') !== (lama === 'Kompensasi')) ubah = true;
      if (lama === 'Kompensasi' && b.status !== 'Kompensasi') {
        const s = db.setoran.find((x) => x.absensi_id === r.id); if (s?.status === DITERIMA) gagal(`Kompensasi ${a.nama} sudah diterima Bendahara. Minta Bendahara membatalkan konfirmasi terlebih dahulu.`); if (s) buang('setoran', s.id);
      }
      const titip = b.status === 'Kompensasi' && lama !== 'Kompensasi', isi = { status: b.status, catatan, dicatat_oleh: pencatat, nominal_kompensasi: b.status !== 'Kompensasi' ? 0 : titip ? tarif : r.nominal_kompensasi };
      if (r) Object.assign(r, isi); else db.absensi.push(r = { id: idBaru(), tanggal, anggota_id: a.id, nama: a.nama, grup: g, ...isi });
      if (titip && !bagi) tambahSetoran(r, tarif);
      log.push(`${a.nama}: ${lama || '(kosong)'} → ${b.status}${titip ? ` (${rp(tarif)}${bagi ? '' : ` ${TITIP}`})` : ''}`);
    }
    if (bagi && ubah) {
      const d = db.absensi.filter((x) => x.tanggal === tanggal && x.status === 'Kompensasi' && !x.status_asal), kas = porsiKas(d.map((x) => x.nominal_kompensasi)), total = d.reduce((a, x) => a + x.nominal_kompensasi, 0), punya = db.setoran.filter((s) => s.tanggal_ronda === tanggal);
      if (d.length < 2) { if (punya.some((s) => s.status === DITERIMA)) gagal(`Perubahan ini menyisakan ${d.length} orang kompensasi, padahal setoran malam itu sudah masuk Kas Ronda. Batalkan konfirmasi setorannya terlebih dahulu.`); punya.forEach((s) => buang('setoran', s.id)); }
      else for (const x of d) if (!punya.some((s) => s.absensi_id === x.id)) tambahSetoran(x, Math.floor(x.nominal_kompensasi / 2));
      log.push(`pembagian ${d.length} orang: ${rp(total - kas)} kopi/konsumsi regu, ${rp(kas)} Kas Ronda${kas ? ` (${TITIP})` : ''}`);
    }
    const m = malamRonda(db, tanggal), saat = kini().toISOString(); if (!pengurus && m.catatan_umum && umum != null && umum !== m.catatan_umum) gagal('Catatan umum sudah diisi. Perubahan hanya bisa dilakukan pengurus.');
    if (umum != null && umum !== m.catatan_umum) log.push('catatan umum diperbarui'); if (!log.length) return '';
    // Nama pencatat pertama tetap tampil: warga yang melengkapi ditambahkan, perubahan pengurus dicatat sebagai koreksi.
    const koreksi = pengurus && !['', pencatat].includes(m.diisi_oleh), pengisi = pengurus || !m.diisi_oleh ? pencatat : m.diisi_oleh.includes(pencatat) || m.diisi_oleh.length > 150 ? m.diisi_oleh : `${m.diisi_oleh}, ${pencatat}`;
    db.ronda_malam = [...db.ronda_malam.filter((x) => x.tanggal !== tanggal), { ...m, bagi_kompensasi: bagi, catatan_umum: umum ?? m.catatan_umum, ...(koreksi ? { dikoreksi_oleh: pencatat, dikoreksi_pada: saat } : { diisi_oleh: pengisi, diisi_pada: saat }) }];
    return `Ronda ${tanggal} Group ${g} — ${log.join('; ')}`;
  };

  const RPC = {
    simpan_warga({ p }) { wajibIzin('warga'); if (!['master_admin', 'rt'].includes(sesi.peran)) p = { ...p, wajib_ronda: undefined, alasan_bebas_ronda: undefined, mulai_ipl: undefined }; 
      // Padanan privat.pilih_grup_ronda: kunci pilih_grup hanya dikirim bila pilihannya diubah; kosong = keluarkan dari group.
      const grup = teks(p.pilih_grup), pilih = p.pilih_grup != null && (grup || p.id) && ['master_admin', 'rt'].includes(sesi.peran) && izinAkun(akun()).includes('ronda_absen') && db.ronda.ronda_aktif;
      const id = tulisWarga(p); simpanTautan(); const w = cari('warga', id), a = db.anggota.find((x) => x.warga_id === id);
      if (pilih && pesertaRonda(w)) {
        if (!grup) { if (a?.aktif) RPC.hapus_anggota({ p_id: a.id }); }
        else if (!a?.aktif || a.grup !== grup) RPC.simpan_anggota({ p: { id: a?.aktif ? a.id : null, warga_id: id, nama: w.nama, grup, catatan: a?.catatan, is_ketua: false } });
      }
      return id;
    },
    impor_warga({ p_baris }) { wajibIzin('warga'); if (!['master_admin', 'rt'].includes(sesi.peran)) p_baris = p_baris.map((b) => ({ ...b, wajib_ronda: undefined, alasan_bebas_ronda: undefined, mulai_ipl: undefined })); p_baris.forEach(tulisWarga); simpanTautan(); catat('Impor', 'Data Warga', `Impor Excel/CSV: ${p_baris.length} rumah disimpan`); return p_baris.length; },
    atur_hapus_warga_rt({ p_aktif }) {
      wajib('master_admin'); if (typeof p_aktif !== 'boolean') gagal('Pilih Aktif atau Nonaktif.'); const lama = db.settings.hapus_warga_rt; if (lama === p_aktif) return;
      db.settings = { ...db.settings, hapus_warga_rt: p_aktif }; catat('Ubah', 'Keamanan', `Izin hapus warga untuk Pak RT: ${lama ? 'Aktif' : 'Nonaktif'} → ${p_aktif ? 'Aktif' : 'Nonaktif'}`);
    },
    hapus_warga({ p_id }) {
      wajib('master_admin', 'rt'); if (sesi.peran === 'rt') { wajibIzin('warga'); if (db.settings.hapus_warga_rt !== true) gagal('Izin hapus warga untuk Pak RT sedang dinonaktifkan oleh Master Admin.'); }
      const w = cari('warga', p_id);
      if (db.ipl.some((i) => i.warga_id === p_id)) gagal(`Rumah ${sebutWarga(w)} punya riwayat pembayaran IPL. Ubah statusnya menjadi Kosong atau Pindah, jangan dihapus.`);
      const anggota = db.anggota.find((a) => a.aktif && a.warga_id === p_id); if (anggota) Object.assign(anggota, { aktif: false, is_ketua: false });
      for (const a of [...db.anggota, ...db.struktur]) if (a.warga_id === p_id) a.warga_id = null;
      db.ipl_tidak_wajib = db.ipl_tidak_wajib.filter((t) => t.warga_id !== p_id);
      buang('warga', p_id); catat('Hapus', 'Data Warga', `Rumah ${sebutWarga(w)} — ${w.nama} (${w.status})${anggota ? `, keluar dari Group ${anggota.grup}` : ''}`);
    },
    bayar_ipl({ p_warga_id, p_bulan, p_tanggal, p_metode = 'Tunai', p_catatan = '' }) {
      wajibIzin('keuangan_ipl'); cekBuku(p_tanggal); cekTanggal(p_tanggal); const w = cari('warga', p_warga_id), bulan = [...new Set(p_bulan)].sort();
      if (!bulan.length) gagal('Pilih minimal satu bulan.'); if (bulan.length > 24) gagal('Maksimal 24 bulan per transaksi.');
      const no_kuitansi = `IPL-${p_tanggal.slice(0, 7).replace('-', '')}-${String(++db.noKuitansi).padStart(5, '0')}`;
      for (const b of bulan) {
        if (b > bulanDari(batasDepan())) gagal(`IPL paling jauh dibayar untuk bulan ${bulanDari(batasDepan())}.`);
        if (b < jepitMulai('', db)) gagal(`IPL bulan ${b} sebelum pembukuan dimulai.`);
        if (tandaDari(w.id, b) && !izinAkun(akun()).includes('ipl_tidak_wajib')) gagal(`IPL ${sebutWarga(w)} bulan ${b} ditandai Tidak wajib IPL. Hanya pengurus yang memegang izin Tidak Wajib IPL yang bisa mengubahnya.`);
        if (db.ipl.some((i) => i.warga_id === w.id && i.bulan === b && !i.dibatalkan_pada)) gagal(`IPL ${sebutWarga(w)} bulan ${b} sudah lunas.`);
        const t = tarifIpl(db, b);
        db.ipl.push({ id: idBaru(), no_kuitansi, warga_id: w.id, no_rumah: w.no_rumah, nama: w.nama, bulan: b, tanggal_bayar: p_tanggal, nominal: t.total, kas: t.kas, sampah: t.sampah, rukem: t.rukem, metode: p_metode, catatan: p_catatan, dicatat_oleh: oleh(), dibuat_pada: kini().toISOString() });
      }
      catat('Tambah', 'IPL', `IPL ${alamatNama(w.no_rumah, w.nama)} bulan ${bulan.join(', ')}: Belum lunas → Lunas, total ${rp(jumlahTarif(db, bulan).total)} (${no_kuitansi})`);
      return no_kuitansi;
    },
    batal_ipl({ p_ids, p_alasan = 'Salah input' }) {
      wajibIzin('keuangan_ipl'); if (!teks(p_alasan)) gagal('Alasan pembatalan wajib diisi.');
      for (const id of p_ids) { const i = cari('ipl', id); if (i.dibatalkan_pada) gagal('Pembayaran ini sudah dibatalkan.'); if (i.termasuk_saldo_awal) gagal('Centang ini berasal dari form Saldo Bersih. Ubah dari form itu.'); cekBuku(i.tanggal_bayar); batalkan(i); catat('Batal', 'IPL', `IPL ${alamatNama(i.no_rumah, i.nama)} bulan ${i.bulan}: Lunas ${rp(i.nominal)} → Dibatalkan (${i.no_kuitansi}). Alasan: ${teks(p_alasan)}`); }
    },
    /** Padanan public.simpan_ipl_tidak_wajib dan public.batal_ipl_tidak_wajib. */
    simpan_ipl_tidak_wajib({ p_warga_id, p_bulan, p_keterangan }) {
      wajibIzin('ipl_tidak_wajib'); const ket = teks(p_keterangan).replace(/\s+/g, ' '), bulan = [...new Set(p_bulan)].sort(), awal = jepitMulai('', db), akhir = `${tahunBerjalan(hariIni(), db.settings) + 1}-12`;
      if (!ket) gagal('Keterangan wajib diisi.'); if (ket.length > 120) gagal('Keterangan maksimal 120 huruf.'); if (!bulan.length) gagal('Pilih minimal satu bulan.'); if (bulan.length > 24) gagal('Maksimal 24 bulan sekali simpan.');
      const w = cari('warga', p_warga_id, 'Data warga tidak ditemukan.');
      for (const b of bulan) {
        if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(b)) gagal('Bulan IPL tidak valid.'); if (b < awal || b > akhir) gagal(`Tidak wajib IPL hanya bisa ditandai untuk bulan ${awal} sampai ${akhir}.`);
        if (db.ipl.some((i) => i.warga_id === w.id && i.bulan === b && !i.dibatalkan_pada)) gagal(`IPL ${sebutWarga(w)} bulan ${b} sudah lunas, jadi tidak bisa ditandai Tidak wajib IPL.`);
      }
      const baru = bulan.filter((b) => !tandaDari(w.id, b)), ubah = bulan.filter((b) => tandaDari(w.id, b) && tandaDari(w.id, b).keterangan !== ket), rumah = alamatNama(w.no_rumah, w.nama);
      if (ubah.length) { for (const b of ubah) Object.assign(tandaDari(w.id, b), { keterangan: ket, diubah_oleh: oleh(), diubah_pada: kini().toISOString() }); catat('Ubah', 'IPL', `IPL ${rumah} bulan ${ubah.join(', ')}: keterangan Tidak wajib IPL diubah menjadi "${ket}"`); }
      if (baru.length) { for (const b of baru) db.ipl_tidak_wajib.push({ warga_id: w.id, bulan: b, keterangan: ket, dicatat_oleh: oleh(), dibuat_pada: kini().toISOString(), diubah_oleh: '', diubah_pada: null }); catat('Tambah', 'IPL', `IPL ${rumah} bulan ${baru.join(', ')}: ditandai Tidak wajib IPL. Keterangan: ${ket}`); }
      return baru.length + ubah.length;
    },
    batal_ipl_tidak_wajib({ p_warga_id, p_bulan }) {
      wajibIzin('ipl_tidak_wajib'); const w = cari('warga', p_warga_id, 'Data warga tidak ditemukan.'), kena = db.ipl_tidak_wajib.filter((t) => t.warga_id === w.id && p_bulan.includes(t.bulan)).map((t) => t.bulan).sort();
      if (!kena.length) gagal('Bulan itu sudah tidak bertanda Tidak wajib IPL.'); db.ipl_tidak_wajib = db.ipl_tidak_wajib.filter((t) => t.warga_id !== w.id || !kena.includes(t.bulan));
      catat('Batal', 'IPL', `IPL ${alamatNama(w.no_rumah, w.nama)} bulan ${kena.join(', ')}: status Tidak wajib IPL dibatalkan, kembali ke status normal`); return kena.length;
    },
    /** Padanan public.simpan_rincian_ipl. */
    simpan_rincian_ipl({ p }) {
      wajib('master_admin', 'rt'); const r = db.rincian_ipl, akhir = akhirDari(r), b = p.berlaku_mulai, bulanIni = bulanDari(hariIni());
      if (p.asal !== akhir.berlaku_mulai || (p.versi || null) !== (akhir.updated_at || null)) gagal('Rincian IPL baru saja diubah pengurus lain. Muat ulang halaman, lalu coba lagi.');
      if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(b || '') || b < jepitMulai(BATAS_IPL, db)) gagal('Bulan mulai berlaku paling awal Januari 2027.');
      if (!p.pos?.length) gagal('Minimal harus ada 1 pos iuran.'); if (p.pos.length > 20) gagal('Maksimal 20 pos iuran.');
      const pos = p.pos.map((x) => ({ nama: teks(x.nama), nominal: x.nominal, keterangan: teks(x.keterangan), kantong: x.kantong }));
      for (const x of pos) { if (!x.nama || x.nama.length > 80) gagal('Nama pos wajib diisi (maksimal 80 huruf).'); if (!Number.isInteger(x.nominal) || x.nominal < 1 || x.nominal > 10000000) gagal(`Nominal ${x.nama} harus Rp1 sampai Rp10.000.000.`); if (!['kas', 'sampah', 'rukem'].includes(x.kantong)) gagal(`Jenis iuran ${x.nama} tidak dikenal.`); }
      // Perubahan yang belum mulai berlaku boleh dijadwalkan ulang; baris pertama tidak pernah dihapus.
      const sisa = b !== akhir.berlaku_mulai && akhir.berlaku_mulai > bulanIni && r.length > 1 ? r.slice(0, -1) : [...r];
      if (b < akhirDari(sisa).berlaku_mulai) gagal(`Sudah ada rincian yang berlaku mulai ${akhirDari(sisa).berlaku_mulai}. Pilih bulan itu atau sesudahnya.`);
      const ganti = { ...db, rincian_ipl: sisa }, lama = porsiPos(rincianPada(ganti, b).pos), baru = porsiPos(pos);
      if (b < bulanIni && ['kas', 'sampah', 'rukem'].some((k) => lama[k] !== baru[k])) gagal('Nominal bulan yang sudah lewat tidak bisa diubah. Isi "Berlaku mulai" dengan bulan ini atau sesudahnya.');
      db.rincian_ipl = [...sisa.filter((x) => x.berlaku_mulai !== b), { berlaku_mulai: b, pos, catatan: teks(p.catatan).slice(0, 1000), updated_at: kini().toISOString(), updated_by: oleh() }];
      catat('Ubah', 'Rincian IPL', `Berlaku mulai ${b}: total ${rp(lama.total)} → ${rp(totalPos(pos))} (${pos.map((x) => `${x.nama} ${rp(x.nominal)}`).join(', ')})`);
    },
    simpan_transaksi({ p }) {
      wajibIzin(p.kantong === 'ronda' ? 'kas_ronda' : 'keuangan_ipl'); if (p.id) gagal('Catatan yang sudah tersimpan tidak bisa diubah. Batalkan (Salah Input), lalu catat ulang.');
      cekBuku(p.tanggal, p.kantong); cekTanggal(p.tanggal, p.kantong); if (!teks(p.keterangan)) gagal('Keterangan wajib diisi.'); if (!Number.isInteger(p.jumlah) || p.jumlah < 1 || p.jumlah > 2e9) gagal('Jumlah harus angka bulat Rp1 sampai Rp2.000.000.000.');
      if (!['masuk', 'keluar'].includes(p.jenis) || !KANTONG[p.kantong]) gagal('Jenis transaksi atau kas tidak dikenal.'); if (p.jenis === 'keluar' && !teks(p.penerima)) gagal('Diserahkan ke / Penerima wajib diisi.');
      const t = { id: idBaru(), tanggal: p.tanggal, jenis: p.jenis, kantong: p.kantong, kategori: p.kategori || 'Lainnya', keterangan: teks(p.keterangan), penerima: teks(p.penerima), nota_path: cekNota(p.nota_path), nota_dibersihkan_pada: null, jumlah: p.jumlah, kewajiban_id: null, absensi_id: null, dicatat_oleh: oleh(), dibuat_pada: kini().toISOString() };
      db.transaksi.push(t); catat('Tambah', 'Keuangan', `${t.jenis === 'masuk' ? 'Pemasukan' : 'Pengeluaran'} ${rp(t.jumlah)} ${KANTONG[t.kantong].nama} tanggal ${t.tanggal}: ${t.keterangan}${t.penerima ? `, diserahkan ke ${t.penerima}` : ''}`); return t.id;
    },
    batal_transaksi({ p_id }) {
      const t = cari('transaksi', p_id); wajibIzin(t.kantong === 'ronda' ? 'kas_ronda' : 'keuangan_ipl'); if (t.absensi_id) gagal('Ini Kompensasi Susulan. Batalkan lewat Batalkan Kompensasi Susulan supaya status absensinya ikut kembali.'); if (t.kewajiban_id) gagal('Transaksi ini berasal dari Tagihan Rutin. Batalkan dari kartu tagihannya.'); if (t.dibatalkan_pada) gagal('Transaksi ini sudah dibatalkan.');
      cekBuku(t.tanggal, t.kantong); batalkan(t); catat('Batal', 'Keuangan', `${t.jenis === 'masuk' ? 'Pemasukan' : 'Pengeluaran'} ${rp(t.jumlah)} (${KANTONG[t.kantong === 'ronda' ? 'ronda' : 'kas'].nama}) tanggal ${t.tanggal}: ${t.keterangan} → Dibatalkan karena salah input`);
    },
    bayar_kewajiban({ p }) {
      wajibIzin('keuangan_ipl'); cekBuku(p.tanggal); cekTanggal(p.tanggal); if (!JENIS_TAGIHAN.includes(p.jenis)) gagal('Jenis tagihan tidak dikenal.'); const nama = TAGIHAN[p.jenis].nama;
      if (p.bulan < db.settings.periode_mulai) gagal('Bulan sebelum periode pembukuan.'); if (p.bulan > bulanDari(batasDepan())) gagal(`Bulan ${p.bulan} terlalu jauh ke depan.`);
      if (!Number.isInteger(p.jumlah) || p.jumlah < 1 || p.jumlah > 2e9) gagal('Jumlah harus angka bulat Rp1 sampai Rp2.000.000.000.');
      if (db.kewajiban.some((k) => k.jenis === p.jenis && k.bulan === p.bulan && !k.dibatalkan_pada)) gagal(`${nama} bulan ${p.bulan} sudah lunas.`);
      const umum = { tanggal: p.tanggal, dicatat_oleh: oleh(), dibuat_pada: kini().toISOString() }, k = { id: idBaru(), jenis: p.jenis, bulan: p.bulan, total: p.jumlah, catatan: teks(p.catatan), sebelum_pembukuan: false, ...umum }; db.kewajiban.push(k);
      db.transaksi.push({ id: idBaru(), jenis: 'keluar', kantong: 'kas', kategori: nama, keterangan: `Bayar ${nama} ${namaBulan(p.bulan)}${k.catatan ? ` (${k.catatan})` : ''}`, penerima: teks(p.penerima), nota_path: cekNota(p.nota_path), nota_dibersihkan_pada: null, jumlah: p.jumlah, kewajiban_id: k.id, ...umum });
      catat('Tambah', 'Tagihan Rutin', `${nama} bulan ${p.bulan}: Belum dibayar → Lunas ${rp(p.jumlah)}`); return k.id;
    },
    batal_kewajiban({ p_id }) {
      wajibIzin('keuangan_ipl'); const k = cari('kewajiban', p_id); if (k.dibatalkan_pada) gagal('Pembayaran ini sudah dibatalkan.'); cekBuku(k.tanggal); batalkan(k); db.transaksi.filter((t) => t.kewajiban_id === p_id).forEach(batalkan);
      catat('Batal', 'Tagihan Rutin', `${TAGIHAN[k.jenis].nama} bulan ${k.bulan}: Lunas ${rp(k.total)} → Dibatalkan karena salah input`);
    },
    /** Padanan public.simpan_saldo_bersih. Boleh disimpan ulang selama belum ada buku yang ditutup. */
    simpan_saldo_bersih({ p }) {
      wajib('master_admin', 'bendahara'); wajibIzin('keuangan_ipl'); const s = db.settings, t0 = tanggalSaldoBersih(db), awal = s.periode_mulai, umum = { dicatat_oleh: oleh(), dibuat_pada: kini().toISOString() };
      if (db.tutup_buku.length) gagal('Saldo Bersih terkunci karena sudah ada buku yang ditutup. Admin perlu membuka buku terlebih dahulu.');
      for (const k of ['kas', 'ronda']) if (!Number.isInteger(p[k]) || p[k] < 0 || p[k] > 2e9) gagal('Saldo harus angka bulat Rp0 sampai Rp2.000.000.000.');
      const dobel = db.ipl.filter((i) => !i.dibatalkan_pada && !i.termasuk_saldo_awal && i.tanggal_bayar <= t0).length + db.transaksi.filter((t) => !t.dibatalkan_pada && t.kantong !== 'ronda' && t.tanggal <= t0).length;
      if (dobel) gagal(`Ada ${dobel} catatan uang bertanggal sampai ${tglID(t0)}. Batalkan dulu supaya uangnya tidak terhitung dua kali.`);
      const sampai = new Map(); for (const x of p.lunas || []) { const w = cari('warga', x.id, 'Data warga tidak ditemukan.'); if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(x.sampai || '') || x.sampai < awal || x.sampai > bulanDari(batasDepan())) gagal('Bulan lunas tidak valid.'); sampai.set(w.id, x.sampai); }
      const lama = saldo(siapkan({ ...db, ipl: [], transaksi: [], kewajiban: [], setoran: [] }), 'kas'), lamaRonda = saldo(siapkan({ ...db }), 'ronda', t0);
      Object.assign(s, { saldo_awal_kas: p.kas, saldo_awal_sampah: 0, saldo_awal_rukem: 0, saldo_awal_ronda: p.ronda - (lamaRonda - (s.saldo_awal_ronda || 0)), saldo_bersih_pada: kini().toISOString() });
      db.kewajiban = db.kewajiban.filter((k) => !k.sebelum_pembukuan);   // tagihan Januari dibayar dari pembukuan
      db.ipl = db.ipl.filter((i) => !i.termasuk_saldo_awal || i.bulan <= (sampai.get(i.warga_id) || ''));
      for (const w of db.warga) {
        if (!sampai.has(w.id) || w.status !== 'Aktif') continue; let no = db.ipl.find((i) => i.termasuk_saldo_awal && i.warga_id === w.id)?.no_kuitansi;
        for (let b = jepitMulai(w.mulai_ipl, db); b <= sampai.get(w.id); b = tambahBulan(b, 1)) {
          if (db.ipl.some((i) => i.warga_id === w.id && i.bulan === b && !i.dibatalkan_pada)) continue;
          if (!no) no = `IPL-${t0.slice(0, 7).replace('-', '')}-${String(++db.noKuitansi).padStart(5, '0')}`;
          db.ipl.push({ id: idBaru(), no_kuitansi: no, warga_id: w.id, no_rumah: w.no_rumah, nama: w.nama, bulan: b, tanggal_bayar: t0, nominal: 0, kas: 0, sampah: 0, rukem: 0, metode: 'Tunai', catatan: '', termasuk_saldo_awal: true, ...umum });
        }
      }
      catat('Ubah', 'Keuangan', `Saldo Bersih per ${t0}: Kas Blok C ${rp(lama)} → ${rp(p.kas)}, Kas Ronda ${rp(lamaRonda)} → ${rp(p.ronda)}. ${sampai.size} rumah ditandai sudah bayar IPL sebelum pembukuan`);
    },
    tutup_buku({ p_bulan }) {
      wajib('master_admin', 'bendahara'); wajibIzin('keuangan_ipl'); if (p_bulan < db.settings.periode_mulai) gagal('Bulan sebelum periode pembukuan.');
      if (db.tutup_buku.some((t) => t.bulan === p_bulan)) gagal(`Buku bulan ${p_bulan} sudah ditutup.`); if (p_bulan > bulanDari(hariIni())) gagal(`Bulan ${p_bulan} belum berjalan.`);
      for (let b = db.settings.periode_mulai; b < p_bulan; b = tambahBulan(b, 1)) if (!db.tutup_buku.some((t) => t.bulan === b)) gagal(`Tutup buku harus berurutan. Tutup dulu bulan ${b}.`);
      siapkan(db); const s = Object.fromEntries(Object.keys(KANTONG).map((k) => [k, saldo(db, k, akhirBulan(p_bulan))]));
      db.tutup_buku.push({ bulan: p_bulan, saldo: s, ditutup_oleh: oleh(), ditutup_pada: kini().toISOString() });
      catat('Tutup Buku', 'Tutup Buku', `Buku ${p_bulan}: Terbuka → Ditutup. Saldo Kas Blok C ${rp(s.kas)}, Kas Ronda ${rp(s.ronda)}`);
    },
    buka_buku({ p_bulan, p_alasan }) {
      wajib('master_admin'); if (!teks(p_alasan)) gagal('Alasan membuka buku wajib diisi.'); if (!db.tutup_buku.some((t) => t.bulan === p_bulan)) gagal(`Buku bulan ${p_bulan} tidak sedang ditutup.`);
      const ujung = akhirDari(bulanTutup(db)); if (p_bulan < ujung) gagal(`Buka buku harus dari bulan terakhir yang ditutup (${ujung}).`);
      db.tutup_buku = db.tutup_buku.filter((t) => t.bulan !== p_bulan); catat('Buka Buku', 'Tutup Buku', `Buku ${p_bulan}: Ditutup → Terbuka. Alasan: ${teks(p_alasan)}`);
    },
    simpan_anggota({ p }) {
      wajib('master_admin', 'rt'); wajibIzin('ronda_absen'); wajibAktif(); const warga_id = p.warga_id || null, w = warga_id && cari('warga', warga_id, 'Data warga tidak ditemukan.'), nama = teks(p.nama) || w?.nama; if (!nama) gagal('Nama anggota wajib diisi.');
      if (!daftarGrup(db).includes(p.grup)) gagal(`Group ${p.grup} tidak ada di jadwal aktif.`);
      const pemilik = warga_id && db.anggota.find((a) => a.warga_id === warga_id && a.id !== p.id);
      if (pemilik?.aktif) gagal(`${sebutWarga(w)} sudah terdaftar di Group ${pemilik.grup}.`);
      // Pernah dikeluarkan: aktifkan lagi catatan lamanya supaya riwayat absensi menyambung.
      const id = p.id || pemilik?.id; if (pemilik && p.id) pemilik.warga_id = null;
      const semula = id && cari('anggota', id, 'Anggota tidak ditemukan.');
      if (!warga_id && !semula?.aktif) gagal('Pilih warga dari Data Warga. Bila belum ada, tambahkan dulu di menu Data Warga.');
      if (semula?.warga_id && semula.warga_id !== warga_id) gagal(`${semula.nama} sudah terhubung ke Data Warga dan tautannya tidak bisa dilepas atau diganti. Keluarkan dari group bila tidak ikut ronda lagi.`);
      if (w && w.status !== 'Aktif' && !db.anggota.some((a) => a.id === id && a.aktif && a.warga_id === warga_id)) gagal(`${sebutWarga(w)} berstatus ${w.status}. Pilih warga aktif.`);
      if (w && w.status === 'Aktif' && !pesertaRonda(w) && !db.anggota.some((a) => a.id === id && a.aktif && a.warga_id === warga_id)) gagal(`${w.nama} ditandai Bebas Ronda. Ubah dulu di Data Warga.`);
      if (p.is_ketua) for (const a of db.anggota) if (a.grup === p.grup && a.id !== id) a.is_ketua = false;
      const isi = { nama, grup: p.grup, is_ketua: !!p.is_ketua, catatan: teks(p.catatan), warga_id, aktif: true };
      if (!id) { const a = { id: idBaru(), ...isi, urutan: 99 }; db.anggota.push(a); catat('Tambah', 'Ronda', `Anggota ronda ${nama} — Group ${p.grup}${p.is_ketua ? ' (Ketua)' : ''}`); return a.id; }
      const a = cari('anggota', id), lama = { ...a }; Object.assign(a, isi);
      const d = [beda(lama, a, { nama: 'Nama', grup: 'Group', is_ketua: 'Ketua', catatan: 'Catatan', aktif: 'Aktif' }), lama.warga_id !== warga_id && 'Tautan rumah diperbarui'].filter(Boolean).join('; ');
      if (d) catat('Ubah', 'Ronda', `Anggota ronda ${lama.nama} — ${d}`); return id;
    },
    hapus_anggota({ p_id }) {
      wajib('master_admin', 'rt'); wajibIzin('ronda_absen'); wajibAktif(); const a = cari('anggota', p_id);
      if (db.absensi.some((x) => x.anggota_id === p_id) || db.jadwal.some((j) => j.susunan?.some((s) => s.id === p_id))) Object.assign(a, { aktif: false, is_ketua: false }); else buang('anggota', p_id);
      catat('Hapus', 'Ronda', `Anggota ronda ${a.nama} dikeluarkan dari Group ${a.grup}`);
    },
    simpan_absensi({ p_tanggal, p_baris, p_catatan_umum = null }) {
      wajibIzin('ronda_absen'); if (p_tanggal > tambahHari(hariIni(), 1)) gagal('Absensi baru bisa diisi mulai malam sebelum ronda.');
      const nama = teks(akun().nama), log = tulisAbsensi(p_tanggal, p_baris, p_catatan_umum, nama ? `${nama} (${oleh()})` : oleh(), true); if (log) catat('Absensi', 'Ronda', log);
    },
    simpan_absensi_ronda_warga({ p_tanggal, p_baris, p_catatan_umum = null, p_nama }) {
      const nama = teks(p_nama).replace(/\s+/g, ' '); if (!sesi) gagal('Sesi berakhir. Silakan masuk kembali.');
      wajibAktif(); if (p_tanggal !== hariIni() || pukulWIB() >= batasTeks(db).replace('.', ':')) gagal(infoWarga(db, hariIni()) + '.');
      if (nama.length > 60 || !/\p{L}.*\p{L}/u.test(nama)) gagal('Nama Pengisi / Pencatat wajib diisi, minimal 2 huruf.');
      const log = tulisAbsensi(p_tanggal, p_baris, p_catatan_umum, nama, false); if (log) { catat('Absensi', 'Ronda', `${log}. Pencatat: ${nama}`); Object.assign(akhirDari(db.audit), { pelaku: 'Warga', pelaku_nama: nama }); }
    },
    simpan_poster_ronda({ p }) { wajib('master_admin'); tulisPoster(p); catat('Ubah', 'Ronda', 'Tampilan poster jadwal ronda diperbarui'); },
    terapkan_jadwal_ronda({ p }) {
      wajib('master_admin'); wajibAktif(); const { mulai, regu } = p, n = regu?.length, r = db.ronda;
      if (!mulai || !r.ronda_hari_aktif.includes(hariKe(mulai))) gagal(`Tanggal mulai harus jatuh pada hari ronda: ${rapiHari(r.ronda_hari_aktif)}.`); if (mulai < JANGKAR_RONDA) gagal('Jadwal ronda dimulai 27 Desember 2026.');
      if (mulai < r.ronda_berlaku_mulai) gagal(`Pola hari yang sekarang baru berlaku mulai ${tglID(r.ronda_berlaku_mulai)}. Pilih tanggal mulai setelahnya.`); if (malamNonaktif(db, mulai)) gagal('Ronda dinonaktifkan pada tanggal mulai ini. Pilih tanggal setelahnya.');
      cekLiburSetelah(mulai);
      if (!(n >= 2 && n <= HURUF.length)) gagal('Jumlah regu harus 2–26.'); if (db.absensi.some((a) => a.tanggal >= mulai)) gagal('Absensi pada atau setelah tanggal mulai sudah diisi. Pilih tanggal mulai setelahnya.');
      for (const [id, nilai] of Object.entries(p.wajib || {})) { const w = cari('warga', id, 'Data warga tidak ditemukan.'); if (w.wajib_ronda === nilai) continue; w.wajib_ronda = nilai; if (nilai) w.alasan_bebas_ronda = ''; catat('Ubah', 'Data Warga', `Rumah ${sebutWarga(w)} — Status ronda: ${nilai ? 'Bebas → Wajib' : 'Wajib → Bebas'}`); }
      const semua = regu.flatMap((r) => [r.ketua, ...r.anggota].filter(Boolean)); if (new Set(semua).size !== semua.length) gagal('Ada warga yang tercatat di dua regu.');
      for (const id of semua) { const w = cari('warga', id, 'Data warga tidak ditemukan.'); if (!pesertaRonda(w)) gagal(`${w.nama} tidak termasuk peserta ronda (rumah tidak aktif atau Bebas Ronda).`); }
      if (regu.some((r) => !r.ketua && !r.anggota.length)) gagal('Setiap regu minimal berisi satu orang.');
      const polos = semua.map((id) => cari('warga', id)).filter((w) => !w.no_rumah).map((w) => w.nama).sort(); if (polos.length) gagal(`Blok/No. Rumah belum diisi: ${polos.join(', ')}. Lengkapi dulu di Data Warga supaya poster tidak memuat nama tanpa rumah.`);
      bekukanJadwal(mulai);
      for (const a of db.anggota) if (a.aktif) Object.assign(a, { aktif: false, is_ketua: false });
      regu.forEach((r, i) => [r.ketua, ...r.anggota].filter(Boolean).forEach((id, k) => {
        const w = cari('warga', id), isi = { nama: w.nama, grup: HURUF[i], is_ketua: id === r.ketua, urutan: k + 1, aktif: true }, a = db.anggota.find((x) => x.warga_id === id);
        a ? Object.assign(a, isi) : db.anggota.push({ id: idBaru(), warga_id: id, catatan: '', ...isi }); }));
      db.jadwal.push({ mulai, jumlah_regu: n, susunan: null, libur: [], pola: r.ronda_pola, hari_aktif: [...r.ronda_hari_aktif] }); tulisPoster(p.poster || {});
      catat('Terapkan', 'Ronda', `Jadwal ronda baru mulai ${mulai}: ${n} regu, ${semua.length} orang${r.ronda_pola === 'mingguan' && r.ronda_hari_aktif[0] === 0 ? '' : `, pola ${r.ronda_pola} (${rapiHari(r.ronda_hari_aktif)})`}`);
    },
    /** Padanan public.atur_status_ronda, public.simpan_jam_ronda, dan public.simpan_pola_ronda. */
    atur_status_ronda({ p_aktif, p_keterangan = '' }) {
      wajib('master_admin'); if (typeof p_aktif !== 'boolean') gagal('Status ronda tidak valid.'); const r = db.ronda, h = hariIni(), ket = teks(p_keterangan).replace(/\s+/g, ' ') || 'Saat ini tidak ada jadwal ronda warga.', log = [];
      if (ket.length > 150) gagal('Keterangan maksimal 150 huruf.'); let masa = r.ronda_masa_nonaktif;
      if (r.ronda_aktif && !p_aktif) {
        const a = absenAkhir(), awal = pukulWIB() < batasTeks(db).replace('.', ':') ? h : tambahHari(h, 1), dari = a >= awal ? tambahHari(a, 1) : awal;
        masa = [...masa, { dari, sampai: null, dimatikan: h }]; log.push('Aktif → Nonaktif. Jadwal, absensi, dan kompensasi lama dibekukan sebagai arsip');
      } else if (!r.ronda_aktif && p_aktif) {
        // Malam yang pukul 00.00-nya masih nonaktif ikut dilewati, kecuali sakelarnya dimatikan dan dinyalakan di hari yang sama.
        masa = masa.map((m) => m.sampai ? m : { ...m, sampai: m.dimatikan === h ? h : tambahHari(h, 1) }).filter((m) => m.dari < m.sampai); log.push('Nonaktif → Aktif. Malam selama nonaktif tidak dihitung');
      }
      if (ket !== r.ronda_keterangan_nonaktif) log.push(`keterangan: ${ket}`); if (!log.length) return;
      db.ronda = { ...r, ronda_aktif: p_aktif, ronda_keterangan_nonaktif: ket, ronda_masa_nonaktif: masa }; catat('Ubah', 'Pengaturan Ronda', `Status ronda: ${log.join('; ')}`);
    },
    simpan_jam_ronda({ p_selesai, p_batas }) {
      wajib('master_admin', 'rt'); wajibAktif(); const r = db.ronda;
      if (!(p_selesai >= 3 && p_selesai <= 6)) gagal('Jam selesai harus antara 03.00 dan 06.00 WIB.'); if (!(p_batas >= p_selesai + 2 && p_batas <= 18)) gagal('Batas absensi harus antara 2 jam setelah ronda selesai dan pukul 18.00 WIB.');
      if (r.ronda_jam_selesai === p_selesai && r.ronda_batas_absen === p_batas) return;
      db.ronda = { ...r, ronda_jam_selesai: p_selesai, ronda_batas_absen: p_batas }; catat('Ubah', 'Pengaturan Ronda', `Jam selesai: ${jamTeks(r.ronda_jam_selesai)} → ${jamTeks(p_selesai)}; Batas absensi: ${jamTeks(r.ronda_batas_absen)} → ${jamTeks(p_batas)} WIB`);
    },
    simpan_pola_ronda({ p_pola, p_hari, p_mulai }) {
      wajib('master_admin', 'rt'); wajibAktif(); const r = db.ronda, h = hariIni(); if (!['mingguan', 'harian', 'custom'].includes(p_pola)) gagal('Pola ronda tidak dikenal.');
      const hari = p_pola === 'harian' ? [0, 1, 2, 3, 4, 5, 6] : [...new Set(p_hari)].sort(); if (!hari.length || hari.some((x) => !(x >= 0 && x <= 6))) gagal('Pilih hari ronda.');
      if (p_pola === 'mingguan' && hari.length !== 1) gagal('Pola Mingguan harus tepat 1 hari.'); if (p_pola === 'custom' && (hari.length < 2 || hari.length > 6)) gagal('Pola Custom harus 2 sampai 6 hari.');
      if (!p_mulai || p_mulai < h || p_mulai < JANGKAR_RONDA) gagal('Tanggal mulai berlaku paling awal hari ini.'); if (slotMulai(hari, p_mulai) !== p_mulai) gagal(`Tanggal mulai berlaku harus jatuh pada hari ronda yang dipilih (${rapiHari(hari)}).`);
      if (malamNonaktif(db, p_mulai) || (p_mulai === h && pukulWIB() >= batasTeks(db).replace('.', ':'))) gagal('Ronda hari ini sudah lewat. Pilih tanggal mulai setelahnya.');
      const a = absenAkhir(); if (a >= p_mulai) gagal(`Absensi ronda ${tglID(a)} sudah diisi. Pilih tanggal mulai setelahnya.`); cekLiburSetelah(p_mulai);
      const j = akhirDari(db.jadwal), n = j.jumlah_regu; if (r.ronda_pola === p_pola && r.ronda_hari_aktif.join() === hari.join() && akhirJadwal(db, j) >= h) gagal('Pola hari tidak berubah dan jadwalnya masih berjalan.');
      bekukanJadwal(p_mulai); db.jadwal.push({ mulai: p_mulai, jumlah_regu: n, susunan: null, libur: [], pola: p_pola, hari_aktif: hari });
      db.ronda = { ...r, ronda_pola: p_pola, ronda_hari_aktif: hari, ronda_berlaku_mulai: p_mulai };
      catat('Ubah', 'Pengaturan Ronda', `Pola hari: ${r.ronda_pola} (${rapiHari(r.ronda_hari_aktif)}) → ${p_pola} (${rapiHari(hari)}), berlaku mulai ${p_mulai} dari Group A dengan ${n} regu yang sama`);
    },
    /** Padanan public.tunda_ronda dan public.batal_tunda_ronda. */
    tunda_ronda({ p_tanggal, p_alasan, p_keterangan = '' }) {
      if (sesi?.peran !== 'rt') wajibIzin('ronda_absen'); wajibAktif(); const keterangan = teks(p_keterangan).replace(/\s+/g, ' '), t = p_tanggal;
      if (!ALASAN_LIBUR.includes(p_alasan)) gagal('Pilih alasan penundaan.'); if (p_alasan === 'Lainnya' && !keterangan) gagal('Keterangan wajib diisi untuk alasan Lainnya.'); if (keterangan.length > MAKS_KET_LIBUR) gagal(`Keterangan maksimal ${MAKS_KET_LIBUR} huruf.`);
      if (!t) gagal('Pilih malam ronda yang ditunda.'); if (t < hariIni()) gagal('Malam ronda yang sudah lewat tidak bisa ditunda.');
      if (liburPada(db, t)) gagal(`Ronda ${tglID(t)} sudah ditiadakan sebelumnya.`); const grup = grupPada(db, t); if (!grup) gagal('Jadwal ronda untuk tanggal ini belum tersedia.');
      const absen = absenAkhir(); if (absen >= t) gagal(`Absensi ronda ${tglID(absen)} sudah diisi, jadi malam ini tidak bisa ditunda.`);
      if (t !== hariIni() && malamTunda(db, hariIni(), pukulWIB(), absen)?.tanggal !== t) gagal('Hanya malam ronda terdekat yang bisa ditunda.');
      const j = jadwalPada(db, t), ikut = jadwalIkut(db, j), nama = teks(akun().nama), semula = ikut.map((x) => x.jadwal.mulai); for (const x of ikut) x.jadwal.mulai = x.ke;
      const l = { tanggal: t, alasan: p_alasan, keterangan, oleh: nama ? `${nama} (${oleh()})` : oleh(), pada: kini().toISOString(), jadwal_ikut: ikut.length, semula };
      j.libur = [...j.libur, l].sort((a, b) => a.tanggal < b.tanggal ? -1 : 1);
      catat('Tunda', 'Ronda', `Ronda ${t} Group ${grup} ditiadakan: ${sebabLibur(l)}. Pengamanan dialihkan ke pihak keamanan. Group ${grup} dan seluruh regu setelahnya ${mundurTeks(j.hari_aktif)}`);
    },
    batal_tunda_ronda({ p_tanggal }) {
      if (sesi?.peran !== 'rt') wajibIzin('ronda_absen'); wajibAktif(); const l = liburPada(db, p_tanggal); if (!l) gagal('Penundaan ronda tidak ditemukan. Mungkin sudah dibatalkan.');
      const absen = absenAkhir(); if (absen >= p_tanggal) gagal(`Absensi ronda ${tglID(absen)} sudah diisi, jadi penundaan ini tidak bisa dibatalkan.`);
      batalkanLibur(db, p_tanggal); catat('Batal Tunda', 'Ronda', `Penundaan ronda ${p_tanggal} (${sebabLibur(l)}) dibatalkan. Group ${grupPada(db, p_tanggal)} dan seluruh regu setelahnya kembali ke jadwal semula`);
    },
    konfirmasi_setoran({ p_ids, p_tanggal }) {
      wajibIzin('kas_ronda'); cekBuku(p_tanggal, 'ronda'); cekTanggal(p_tanggal, 'ronda'); const s = db.setoran.filter((x) => p_ids.includes(x.id) && x.status === TITIP); if (!s.length) gagal('Setoran sudah dikonfirmasi atau tidak ditemukan.');
      s.forEach((x) => Object.assign(x, { status: DITERIMA, tanggal_terima: p_tanggal, diterima_oleh: oleh(), diterima_pada: kini().toISOString() }));
      catat('Konfirmasi', 'Ronda', `Kompensasi ronda ${s.map((x) => `${x.nama} (${x.tanggal_ronda})`).join(', ')}: ${TITIP} → ${DITERIMA}, ${rp(s.reduce((a, x) => a + x.nominal, 0))} masuk Kas Ronda`); return s.length;
    },
    batal_konfirmasi_setoran({ p_id }) {
      wajibIzin('kas_ronda'); const s = cari('setoran', p_id); if (s.status !== DITERIMA) gagal('Setoran belum dikonfirmasi.'); cekBuku(s.tanggal_terima, 'ronda');
      Object.assign(s, { status: TITIP, tanggal_terima: null, diterima_oleh: '', diterima_pada: null }); catat('Batal Konfirmasi', 'Ronda', `Kompensasi ronda ${s.nama} (${s.tanggal_ronda}) ${rp(s.nominal)}: ${DITERIMA} → ${TITIP}`);
    },
    catat_kompensasi_susulan({ p }) {
      wajibIzin('kas_ronda'); wajibAktif(); const a = cari('absensi', p.absensi_id, 'Absensi tidak ditemukan. Isi dulu absensi malam itu.'), t = p.tanggal;
      if (a.status === 'Kompensasi') gagal(`Kompensasi ${a.nama} untuk ronda ${tglID(a.tanggal)} sudah tercatat.`); if (!['Alfa', 'Izin Kerja', 'Sakit'].includes(a.status)) gagal('Kompensasi susulan hanya untuk yang tidak hadir (Alfa, Izin, atau Sakit).');
      if (!t) gagal('Tanggal bayar wajib diisi.'); if (t < a.tanggal || t > hariIni()) gagal(`Tanggal bayar harus antara tanggal rondanya (${tglID(a.tanggal)}) dan hari ini.`);
      cekBuku(t, 'ronda'); cekTanggal(t, 'ronda'); const nominal = db.settings.kompensasi_ronda, sapa = /^(bapak|bpk|pak|ibu|bu|mas|mbak)[. ]/i.test(a.nama) ? '' : 'Bapak ';
      const x = { id: idBaru(), tanggal: t, jenis: 'masuk', kantong: 'ronda', kategori: 'Kompensasi Susulan', keterangan: `Kompensasi ronda susulan dari ${sapa}${a.nama} — jadwal ${tgl(a.tanggal)}`, penerima: '', nota_path: null, nota_dibersihkan_pada: null, jumlah: nominal, kewajiban_id: null, absensi_id: a.id, dicatat_oleh: oleh(), dibuat_pada: kini().toISOString() };
      db.transaksi.push(x); catat('Kompensasi Susulan', 'Ronda', `${a.nama}, ronda ${a.tanggal} Group ${a.grup}: ${a.status} → Kompensasi (Susulan). ${rp(nominal)} dibayar ${t}, 100% masuk Kas Ronda`);
      Object.assign(a, { status_asal: a.status, status: 'Kompensasi', nominal_kompensasi: nominal }); return x.id;
    },
    batal_kompensasi_susulan({ p_id }) {
      wajibIzin('kas_ronda'); wajibAktif(); const t = db.transaksi.find((x) => x.id === p_id && x.absensi_id) || gagal('Kompensasi susulan tidak ditemukan.'); if (t.dibatalkan_pada) gagal('Kompensasi susulan ini sudah dibatalkan.');
      cekBuku(t.tanggal, 'ronda'); const a = cari('absensi', t.absensi_id); batalkan(t); catat('Batal Susulan', 'Ronda', `${a.nama}, ronda ${a.tanggal} Group ${a.grup}: Kompensasi (Susulan) → ${a.status_asal}. ${rp(t.jumlah)} keluar dari Kas Ronda`);
      Object.assign(a, { status: a.status_asal, status_asal: null, nominal_kompensasi: 0 });
    },
    simpan_kegiatan({ p }) {
      wajibIzin('pengumuman_dok'); if (!teks(p.judul) || !p.tanggal) gagal('Judul dan tanggal wajib diisi.');
      const isi = { judul: teks(p.judul), tanggal: p.tanggal, lokasi: teks(p.lokasi), keterangan: teks(p.keterangan), estimasi: p.estimasi || 0, realisasi: p.realisasi || 0 };
      if (!p.id) { db.kegiatan.push({ id: idBaru(), ...isi }); return catat('Tambah', 'Kegiatan', `Kegiatan "${isi.judul}" tanggal ${isi.tanggal}, estimasi ${rp(isi.estimasi)}`); }
      const k = cari('kegiatan', p.id), d = beda(k, isi, { judul: 'Judul', tanggal: 'Tanggal', lokasi: 'Lokasi', keterangan: 'Keterangan', estimasi: '$Estimasi', realisasi: '$Realisasi' });
      if (d) catat('Ubah', 'Kegiatan', `Kegiatan "${k.judul}" — ${d}`); Object.assign(k, isi);
    },
    hapus_kegiatan({ p_id }) { wajibIzin('pengumuman_dok'); const k = cari('kegiatan', p_id); buang('kegiatan', p_id); catat('Hapus', 'Kegiatan', `Kegiatan "${k.judul}" tanggal ${k.tanggal}`); },
    simpan_video({ p }) {
      wajibIzin('pengumuman_dok'); if (!teks(p.judul) || !p.tanggal) gagal('Judul dan tanggal wajib diisi.'); if (!/^[\w-]{11}$/.test(p.youtube_id || '')) gagal('Link YouTube tidak valid.');
      const isi = { judul: teks(p.judul), tanggal: p.tanggal, deskripsi: teks(p.deskripsi), youtube_id: p.youtube_id };
      if (!p.id) { db.video.push({ id: idBaru(), ...isi }); return catat('Tambah', 'Dokumentasi Video', `Video "${isi.judul}" (${isi.youtube_id})`); }
      const v = cari('video', p.id), d = beda(v, isi, { judul: 'Judul', tanggal: 'Tanggal', deskripsi: 'Deskripsi', youtube_id: 'Video' }); if (d) catat('Ubah', 'Dokumentasi Video', `Video "${v.judul}" — ${d}`); Object.assign(v, isi);
    },
    hapus_video({ p_id }) { wajibIzin('pengumuman_dok'); const v = cari('video', p_id); buang('video', p_id); catat('Hapus', 'Dokumentasi Video', `Video "${v.judul}" (${v.youtube_id})`); },
    /** Padanan public.simpan_dokumentasi_foto. Tautannya tidak ditulis di riwayat, karena riwayat terbaca warga. */
    simpan_dokumentasi_foto({ p }) {
      wajibIzin('pengumuman_dok'); const lama = db.settings, isi = { dok_foto_tautan: rapiTautanFoto(p.dok_foto_tautan), dok_foto_judul: teks(p.dok_foto_judul).replace(/\s+/g, ' '), dok_foto_ket: teks(p.dok_foto_ket) };
      if (!isi.dok_foto_judul) gagal('Judul wajib diisi.'); if (isi.dok_foto_judul.length > 80) gagal('Judul maksimal 80 huruf.'); if (isi.dok_foto_ket.length > 300) gagal('Keterangan maksimal 300 huruf.');
      const d = [lama.dok_foto_tautan !== isi.dok_foto_tautan && 'Tautan diperbarui', beda(lama, isi, { dok_foto_judul: 'Judul', dok_foto_ket: 'Keterangan' })].filter(Boolean).join('; ');
      db.settings = { ...lama, ...isi }; if (d) catat('Ubah', 'Dokumentasi Foto', d);
    },
    simpan_tema_warna({ p_tema }) {
      wajib('master_admin'); if (!namaTema(p_tema)) gagal('Tema warna tidak dikenal. Pilih salah satu dari 5 tema yang tersedia.');
      const lama = db.settings.tema_warna; if (lama === p_tema) return;
      db.settings = { ...db.settings, tema_warna: p_tema }; catat('Ubah', 'Tema Warna', `Tema portal: ${namaTema(lama)} → ${namaTema(p_tema)}`);
    },
    /** Padanan public.simpan_sapaan_momen. */
    simpan_sapaan_momen({ p_aktif, p_teks }) {
      wajib('master_admin'); const isi = { sapaan_aktif: p_aktif, sapaan_teks: rapiSapaan(p_teks) }, lama = db.settings;
      if (typeof p_aktif !== 'boolean') gagal('Status sapaan wajib dipilih: Aktif atau Nonaktif.');
      if ([...isi.sapaan_teks].length > MAKS_SAPAAN) gagal('Teks sapaan maksimal 70 karakter.');
      if (p_aktif && !isi.sapaan_teks) gagal('Teks sapaan masih kosong. Isi dulu teksnya, atau matikan sakelar.');
      const rupa = (s) => ({ a: s.sapaan_aktif ? 'Aktif' : 'Nonaktif', t: s.sapaan_teks }), d = beda(rupa(lama), rupa(isi), { a: 'Status', t: 'Teks' }); if (!d) return;
      db.settings = { ...lama, ...isi }; catat('Ubah', 'Sapaan Momen', d);
    },
    /** Padanan public.simpan_struktur_pengurus, hapus_struktur_pengurus, dan urutkan_struktur_pengurus. */
    simpan_struktur_pengurus({ p }) {
      wajib('master_admin'); const rapi = (x) => teks(x).replace(/\s+/g, ' '), isi = { kelompok: rapi(p.kelompok), jabatan: rapi(p.jabatan), nama: rapi(p.nama), alamat: teks(p.alamat), keterangan: teks(p.keterangan) };
      if (!isi.kelompok) gagal('Kelompok wajib diisi.'); if (!isi.jabatan) gagal('Jabatan wajib diisi.'); if (!isi.nama) gagal('Nama lengkap wajib diisi.');
      if (isi.kelompok.length > 60) gagal('Nama kelompok maksimal 60 huruf.'); if (isi.jabatan.length > 80 || isi.nama.length > 80) gagal('Jabatan dan nama masing-masing maksimal 80 huruf.');
      if (isi.alamat.length > 120) gagal('Alamat maksimal 120 huruf.'); if (isi.keterangan.length > 300) gagal('Keterangan maksimal 300 huruf.');
      const x = p.id && cari('struktur', p.id, 'Data pengurus tidak ditemukan. Mungkin sudah dihapus.'); isi.warga_id = p.warga_id === undefined ? x?.warga_id ?? null : p.warga_id || null;
      if (isi.warga_id) Object.assign(isi, dataTertaut(cari('warga', isi.warga_id, 'Data warga tidak ditemukan. Mungkin sudah dihapus.'))); else isi.no_hp = rapiHp(p.no_hp);
      const sama = (k) => k.toLowerCase() === isi.kelompok.toLowerCase();
      isi.kelompok = Object.keys(KERANGKA).find(sama) || db.struktur.find((y) => y.id !== p.id && sama(y.kelompok))?.kelompok || isi.kelompok;
      isi.urutan = x?.kelompok === isi.kelompok ? x.urutan : Math.max(0, ...db.struktur.filter((y) => y.kelompok === isi.kelompok).map((y) => y.urutan)) + 1;
      if (!x) { const b = { id: idBaru(), ...isi }; db.struktur.push(b); catat('Tambah', 'Struktur Pengurus', `${b.jabatan}: ${b.nama} (${b.kelompok})`); return b.id; }
      const d = [beda(x, isi, { kelompok: 'Kelompok', jabatan: 'Jabatan', nama: 'Nama', alamat: 'Alamat', keterangan: 'Keterangan' }), x.no_hp !== isi.no_hp && 'No. HP diperbarui', (x.warga_id ?? null) !== isi.warga_id && (isi.warga_id ? 'Ditautkan ke Data Warga' : 'Tautan ke Data Warga dilepas')].filter(Boolean).join('; ');
      if (d) catat('Ubah', 'Struktur Pengurus', `${x.jabatan}: ${x.nama} — ${d}`); Object.assign(x, isi); return x.id;
    },
    hapus_struktur_pengurus({ p_id }) { wajib('master_admin'); const x = cari('struktur', p_id, 'Data pengurus tidak ditemukan. Mungkin sudah dihapus.'); buang('struktur', p_id); catat('Hapus', 'Struktur Pengurus', `${x.jabatan}: ${x.nama} (${x.kelompok})`); },
    urutkan_struktur_pengurus({ p_ids }) {
      wajib('master_admin'); const d = p_ids.map((id) => db.struktur.find((x) => x.id === id)), k = d[0]?.kelompok;
      if (!k || new Set(p_ids).size !== p_ids.length || d.some((x) => x?.kelompok !== k) || d.length !== db.struktur.filter((x) => x.kelompok === k).length) gagal('Daftar pengurus baru saja berubah. Muat ulang halaman, lalu coba lagi.');
      if (d.every((x, i) => x.urutan === i + 1)) return; d.forEach((x, i) => { x.urutan = i + 1; }); catat('Ubah', 'Struktur Pengurus', `Urutan ${k}: ${d.map((x) => `${x.jabatan} ${x.nama}`).join(', ')}`);
    },
    simpan_pengaturan({ p }) {
      wajib('master_admin'); const lama = { ...db.settings }, ubah = Object.keys(p).filter((k) => p[k] !== lama[k]), s = { ...lama, ...p };
      if (ubah.some((k) => k.startsWith('saldo_awal_'))) gagal('Saldo awal diisi lewat form Saldo Bersih.');
      if (ubah.some((k) => k.startsWith('ipl_'))) gagal('Nominal IPL sekarang diubah lewat Rincian IPL di halaman IPL Warga.');
      if (s.tgl_mulai_bayar < 1 || s.tgl_jatuh_tempo > 28 || s.tgl_mulai_bayar > s.tgl_jatuh_tempo) gagal('Tanggal bayar harus 1–28 dan tanggal mulai tidak melewati jatuh tempo.');
      if (s.jumlah_petugas < 1 || s.jumlah_petugas > 20 || s.gaji_per_orang < 1) gagal('Jumlah petugas harus 1–20 dan gaji lebih dari 0.');
      if (s.kompensasi_ronda < 1 || s.kompensasi_ronda > 10000000) gagal('Kompensasi ronda harus Rp1 sampai Rp10.000.000.');
      const d = beda(lama, s, { kop_nama: 'Kop baris 1', kop_blok: 'Kop baris 2', kop_alamat: 'Kop alamat', nama_ketua_rt: 'Nama Ketua RT', nama_bendahara: 'Nama Bendahara', nama_ketua_ronda: 'Nama Keamanan', kompensasi_ronda: '$Kompensasi ronda', jumlah_petugas: 'Jumlah petugas keamanan', gaji_per_orang: '$Patokan Keamanan per petugas', tgl_mulai_bayar: 'Tanggal mulai bayar', tgl_jatuh_tempo: 'Tanggal jatuh tempo', bank_nama: 'Bank', bank_rekening: 'No. rekening', bank_atas_nama: 'Atas nama', wa_bendahara: 'WA Bendahara', qris_statis: 'String QRIS' });
      // Penanda tangan poster mengikuti nama pejabat, kecuali Admin sudah menulis nama lain di poster.
      for (const [k, t] of [['nama_ketua_rt', 'rt'], ['nama_ketua_ronda', 'keamanan']]) { const x = db.poster?.[t]; if (x && s[k] !== lama[k] && ['', lama[k] || ''].includes(x.nama || '')) x.nama = s[k].slice(0, 80); }
      db.settings = s; if (d) catat('Ubah', 'Pengaturan', d);
    },
    /** Padanan RPC Catatan Pengurus. Sengaja tanpa catat(): Riwayat Perubahan bisa dibaca warga. */
    get_catatan_pengurus() { wajibPengurus(); return salinDalam([...db.catatan_pengurus].reverse().map(({ dibuat_oleh, ...c }) => ({ ...c, milik_saya: dibuat_oleh === sesi.username }))); },
    simpan_catatan_pengurus({ p }) {
      wajibPengurus(); const lama = p.id && catatanMilik(p.id), isi = { judul: teks(p.judul).replace(/\s+/g, ' '), isi: teks(p.isi), bulan: teks(p.bulan) };
      if (!isi.judul || !isi.isi) gagal('Judul dan isi catatan wajib diisi.'); if (isi.judul.length > 100) gagal('Judul maksimal 100 huruf.'); if (isi.isi.length > 2000) gagal('Isi catatan maksimal 2.000 huruf.'); if (!BULAN_CATATAN.test(isi.bulan)) gagal('Bulan catatan tidak valid.');
      if (!lama) { const id = idBaru(); db.catatan_pengurus.push({ id, ...isi, selesai: false, dibuat_oleh: sesi.username, pembuat_jabatan: oleh(), pembuat_nama: sesi.nama || '', dibuat_pada: kini().toISOString(), diubah_pada: null, diubah_nama: '', selesai_pada: null, selesai_nama: '' }); return id; }
      if (Object.keys(isi).some((k) => isi[k] !== lama[k])) Object.assign(lama, isi, { diubah_pada: kini().toISOString(), diubah_nama: sesi.nama || oleh() }); return lama.id;
    },
    tandai_catatan_pengurus({ p_id, p_selesai }) { const c = catatanMilik(p_id); if (typeof p_selesai !== 'boolean') gagal('Status catatan tidak valid.'); if (c.selesai !== p_selesai) Object.assign(c, { selesai: p_selesai, selesai_pada: p_selesai ? kini().toISOString() : null, selesai_nama: p_selesai ? sesi.nama || oleh() : '' }); },
    hapus_catatan_pengurus({ p_id }) { wajib('master_admin'); cari('catatan_pengurus', p_id, 'Catatan tidak ditemukan. Mungkin sudah dihapus.'); buang('catatan_pengurus', p_id); },
    hapus_catatan_pengurus_bulan({ p_bulan, p_jumlah }) {
      wajib('master_admin'); if (!BULAN_CATATAN.test(p_bulan || '')) gagal('Bulan catatan tidak valid.'); const n = db.catatan_pengurus.filter((c) => c.bulan === p_bulan).length;
      if (!n) gagal('Tidak ada catatan di bulan ini.'); if (n !== p_jumlah) gagal('Jumlah catatan bulan ini sudah berubah, jadi tidak ada yang dihapus. Periksa daftarnya, lalu coba lagi.');
      db.catatan_pengurus = db.catatan_pengurus.filter((c) => c.bulan !== p_bulan); return n;
    },
    /** Angka simulasi: jumlah barisnya sungguhan, ukurannya perkiraan. Padanan public.get_kapasitas_database_admin. */
    get_kapasitas_database_admin() {
      wajib('master_admin'); const MB = 1048576, meter = (terpakai, batas) => ({ terpakai, batas, sisa: Math.max(0, batas - terpakai), persen: Math.round(terpakai / batas * 1e4) / 100 });
      const isi = { warga: db.warga, ipl_pembayaran: db.ipl, rincian_ipl: db.rincian_ipl, transaksi: db.transaksi, kewajiban: db.kewajiban, tutup_buku: db.tutup_buku, ronda_anggota: db.anggota, ronda_jadwal: db.jadwal, ronda_absensi: db.absensi, ronda_malam: db.ronda_malam, ronda_setoran: db.setoran, ronda_pengaturan: [db.ronda], kegiatan: db.kegiatan, video: db.video, struktur_pengurus: db.struktur, dokumen_pbb: db.dokumen_pbb ? [db.dokumen_pbb] : [], catatan_pengurus: db.catatan_pengurus, profiles: db.staff, audit_logs: db.audit, settings: Object.keys(db.settings) };
      const tabel = Object.entries(isi).map(([nama, d]) => ({ tabel: nama, baris: d.length, ukuran: (4 + Math.ceil(d.length * 420 / 8192)) * 8192 })).sort((a, b) => b.ukuran - a.ukuran || (a.tabel < b.tabel ? -1 : 1)), portal = tabel.reduce((a, t) => a + t.ukuran, 0), sistem = Math.round(27.4 * MB);
      return { database: { ...meter(portal + sistem, 500 * MB), portal, sistem }, storage: { ...meter(Math.round(3.2 * MB), 1024 * MB), jumlah_file: 14, terbaca: true }, tabel, waktu: kini().toISOString() };
    },
    /** Padanan public.get_foto_nota_lama dan public.bersihkan_foto_nota. Tidak ditulis ke Riwayat Perubahan, sama seperti di server. */
    get_foto_nota_lama() {
      wajib('master_admin'); const th = +hariIni().slice(0, 4), per = new Map(), isi = (t) => { const n = +t.tanggal.slice(0, 4); if (!per.has(n)) per.set(n, { tahun: n, jumlah: 0, ukuran: 0, tertunda: 0, dibersihkan: 0 }); return per.get(n); };
      for (const t of db.transaksi) { if (t.nota_path) { const x = isi(t); if (notaHilang.has(t.nota_path)) x.tertunda++; else { x.jumlah++; x.ukuran += nota.get(t.nota_path)?.size || 200000; } } if (t.nota_dibersihkan_pada) isi(t).dibersihkan++; }
      const semua = [...per.values()]; return { tahun_sekarang: th, terkunci: semua.filter((x) => x.tahun >= th).reduce((a, x) => a + x.jumlah, 0), daftar: semua.filter((x) => x.tahun < th).sort((a, b) => b.tahun - a.tahun) };
    },
    bersihkan_foto_nota({ p_tahun }) {
      wajib('master_admin'); const th = +hariIni().slice(0, 4); if (!Number.isInteger(p_tahun) || p_tahun < 2000 || p_tahun > 2200) gagal('Tahun tidak valid.');
      if (p_tahun >= th) gagal(`Foto nota tahun ${p_tahun} dikunci. Yang bisa dibersihkan hanya tahun sebelum ${th}.`);
      const milik = db.transaksi.filter((t) => t.nota_path && +t.tanggal.slice(0, 4) === p_tahun), hilang = milik.filter((t) => notaHilang.has(t.nota_path)), sisa = milik.filter((t) => !notaHilang.has(t.nota_path)).map((t) => t.nota_path);
      hilang.forEach((t) => Object.assign(t, { nota_path: null, nota_dibersihkan_pada: kini().toISOString() })); return { ditandai: hilang.length, berkas: sisa };
    },
    /** Padanan public.ekspor_backup_penuh. Ditandai bukan data asli, jadi ditolak alat/pulihkan-dari-json.py. */
    ekspor_backup_penuh() {
      wajib('master_admin'); const { ipl, anggota, absensi, setoran, jadwal, struktur, poster, settings, staff, audit, warga, rincian_ipl, transaksi, kewajiban, tutup_buku, ronda_malam, ronda, kegiatan, video, dokumen_pbb, catatan_pengurus, ipl_tidak_wajib } = db;
      const tabel = { warga, ipl_pembayaran: ipl, ipl_tidak_wajib, rincian_ipl, transaksi, kewajiban, tutup_buku, ronda_anggota: anggota, ronda_jadwal: jadwal, ronda_absensi: absensi, ronda_malam, ronda_setoran: setoran, ronda_poster: poster ? [{ id: true, isi: poster }] : [], ronda_pengaturan: [{ id: 1, ...ronda }],
        struktur_pengurus: struktur, dokumen_pbb: dokumen_pbb ? [{ id: true, ...dokumen_pbb }] : [], kegiatan, video, catatan_pengurus, settings: Object.entries(settings).map(([kunci, nilai]) => ({ kunci, nilai })), audit_logs: audit };
      return salinDalam({ format: 'blokc-backup-penuh', versi: 2, skema: '2026-12-31', sumber: uji ? 'uji-coba' : 'preview', diekspor_pada: kini().toISOString(), daftar_tabel: Object.keys(tabel), tabel,
        akun_pengurus: staff.map((a) => ({ username: a.username, nama: a.nama, peran: a.peran, izin: a.permissions ?? null })),
        sequence: { kuitansi_seq: { nilai: Math.max(1, db.noKuitansi), terpakai: db.noKuitansi > 0 }, audit_logs_id_seq: { nilai: akhirDari(audit)?.id || 1, terpakai: audit.length > 0 } } });
    },
    /** Padanan public.simpan_dokumen_pbb dan public.hapus_dokumen_pbb. */
    simpan_dokumen_pbb({ p }) {
      wajib(...PENGELOLA_PBB); const lama = db.dokumen_pbb, isi = { judul: teks(p.judul).replace(/\s+/g, ' '), catatan: teks(p.catatan), updated_at: kini().toISOString(), updated_by: oleh() };
      if (isi.judul.length > 100) gagal('Judul maksimal 100 huruf.'); if (isi.catatan.length > 300) gagal('Catatan maksimal 300 huruf.');
      if (!p.file_path) { if (!lama) gagal('Pilih file PDF terlebih dahulu.'); const d = beda(lama, isi, { judul: 'Judul', catatan: 'Catatan' }); if (d) { Object.assign(lama, isi); catat('Ubah', 'Data PBB', d); } return null; }
      const f = berkas.get(p.file_path) || gagal('File PDF belum sampai di penyimpanan. Coba unggah lagi.'), nama = teks(p.file_name); if (!/\.pdf$/i.test(nama)) gagal('File harus berformat PDF (.pdf).');
      db.dokumen_pbb = { file_path: p.file_path, file_name: nama, file_size: f.size, ...isi };
      catat(lama ? 'Ubah' : 'Tambah', 'Data PBB', lama ? `Dokumen diganti: ${lama.file_name} → ${nama}` : `Dokumen diunggah: ${nama}`); return lama?.file_path ?? null;
    },
    hapus_dokumen_pbb() { wajib(...PENGELOLA_PBB); const lama = db.dokumen_pbb || gagal('Dokumen sudah dihapus.'); db.dokumen_pbb = null; catat('Hapus', 'Data PBB', `Dokumen dihapus: ${lama.file_name}`); return lama.file_path; },
    ganti_pin({ p_pin }) { wajib('master_admin'); if (!/^\d{6}$/.test(p_pin)) gagal('PIN harus 6 angka.'); if (p_pin === '123456') gagal('Gunakan PIN selain 123456.'); db.pin = p_pin; catat('Ubah', 'Keamanan', 'PIN Warga diganti; semua sesi warga diakhiri'); },
    admin_buat_staff({ p_username, p_nama, p_jabatan, p_permissions, p_password }) {
      wajib('master_admin'); const u = teks(p_username).toLowerCase(), jabatan = rapiJabatan(p_jabatan), permissions = rapiIzin(p_permissions);
      if (db.staff.some((x) => x.username === u)) gagal(`Username ${u} sudah dipakai.`); if (!/^[a-z0-9._-]{2,30}$/.test(u)) gagal('Username 2–30 karakter: huruf kecil, angka, titik, strip.'); if ((p_password || '').length < 8) gagal('Password minimal 8 dan maksimal 72 karakter.');
      db.staff.push({ username: u, nama: teks(p_nama), peran: 'pengurus', jabatan, permissions, password: p_password, aktif: true }); catat('Tambah', 'Keamanan', `Akun ${u} dibuat. Jabatan: ${jabatan}. Izin: ${labelIzin(permissions)}`);
    },
    admin_ubah_staff({ p_username, p_nama, p_jabatan, p_permissions }) {
      wajib('master_admin'); const a = cariAkun(p_username); if (a.peran === 'master_admin') gagal('Izin akun Master Admin tidak bisa diubah.');
      const isi = { nama: teks(p_nama), jabatan: rapiJabatan(p_jabatan), permissions: rapiIzin(p_permissions) }, lama = { n: a.nama, j: a.jabatan || LABEL_PERAN[a.peran], i: labelIzin(izinAkun(a)) };
      const d = beda(lama, { n: isi.nama, j: isi.jabatan, i: labelIzin(isi.permissions) }, { n: 'Nama', j: 'Jabatan', i: 'Izin' }); Object.assign(a, isi); if (d) catat('Ubah', 'Keamanan', `Akun ${a.username} — ${d}`);
    },
    admin_reset_staff({ p_username, p_password }) {
      wajib('master_admin'); const a = cariAkun(p_username); if (a.peran === 'master_admin' && a.username !== sesi.username) gagal('Akun Admin lain tidak bisa diubah dari sini.');
      if ((p_password || '').length < 8) gagal('Password minimal 8 dan maksimal 72 karakter.'); a.password = p_password; catat('Ubah', 'Keamanan', `Akun ${a.username}: password disetel ulang`);
    },
    admin_status_staff({ p_username, p_aktif }) { wajib('master_admin'); const a = db.staff.find((x) => x.username === p_username) || gagal('Akun tidak ditemukan.'); if (a.peran === 'master_admin') gagal('Akun Admin tidak bisa dinonaktifkan.'); catat('Ubah', 'Keamanan', `Akun ${a.username}: ${a.aktif ? 'Aktif' : 'Nonaktif'} → ${p_aktif ? 'Aktif' : 'Nonaktif'}`); a.aktif = p_aktif; },
  };

  /** Seluruh data; yang dikirim ke tampilan disaring per tahun seperti di server. */
  async function lengkap() {
      if (!sesi || akun().aktif === false) return { ok: false };
      const d = salinDalam(db), izin = sesi.peran === 'warga' ? [] : izinAkun(akun());
      delete d.pin; delete d.audit; delete d.dokumen_pbb; delete d.catatan_pengurus;
      if (!izin.some((k) => k === 'warga' || k === 'keuangan_ipl')) d.warga.forEach((w) => delete w.no_hp);
      d.staff = sesi.peran === 'master_admin' ? d.staff.map(({ password, ...s }) => s) : [];
      return { ...d, ok: true, peran: sesi.peran, nama: sesi.nama, jabatan: oleh(), izin, pin_bawaan: sesi.peran === 'master_admin' && db.pin === '123456' };
    }

  return {
    online: false, hariIni,
    async rpc(nama, args) {
      const cadangan = JSON.stringify(db, (k, v) => k === 'peta' || k === 'buku' ? undefined : v);
      try { const h = RPC[nama](args); delete db.peta; delete db.buku; simpan(); return h; } catch (e) { db = JSON.parse(cadangan); throw e; }
    },
    data: async () => ringkasPortal(await lengkap(), hariIni()),
    tahun: async (t) => isiTahun(await lengkap(), t),
    lengkap,
    async audit(sebelum, batas) { return db.audit.filter((a) => (!sebelum || a.id < sebelum) && (sesi?.peran !== 'warga' || a.modul !== 'Keamanan')).reverse().slice(0, batas); },
    /** Padanan public.ambil_sapaan_momen. */
    async sapaan() { const { sapaan_aktif: aktif, sapaan_teks: teks } = db.settings; return { aktif: aktif === true && !!teks, teks: aktif === true ? teks : '' }; },
    /** Tiruan bucket Storage, dengan batas peran, jenis, dan ukuran yang sama. */
    pbb: {
      baca: async () => { if (!sesi) return { ok: false }; const { updated_by, ...dokumen } = db.dokumen_pbb || {}; return { ok: true, dokumen: db.dokumen_pbb && dokumen, sisa: PENGELOLA_PBB.includes(sesi.peran) ? [...berkas.keys()].filter((k) => k !== db.dokumen_pbb?.file_path) : [] }; },
      berkas: async (path) => path === db.dokumen_pbb?.file_path && berkas.get(path) || gagal('File PDF tidak ditemukan di penyimpanan. Coba lagi, atau minta pengurus mengunggahnya ulang.'),
      async unggah(path, f) { wajib(...PENGELOLA_PBB); if (f.type !== 'application/pdf') gagal('File harus berformat PDF (.pdf).'); if (f.size > MAKS_PDF) gagal('Ukuran file PDF maksimal 5 MB.'); berkas.set(path, f); },
      async buang(daftar) { wajib(...PENGELOLA_PBB); for (const p of daftar) if (p === db.dokumen_pbb?.file_path || !berkas.delete(p)) gagal('File lama belum terhapus.'); },
    },
    /** Tiruan bucket nota-kas. Foto hanya di memori, jadi hilang setelah halaman dimuat ulang. */
    nota: {
      berkas: async (path) => nota.get(path) || gagal('Foto nota tidak tersedia di mode percobaan ini.'),
      async unggah(path, f) { wajibNota(); if (f.type !== 'image/jpeg' || f.size > MAKS_NOTA) gagal('Foto nota tidak bisa dipakai.'); nota.set(path, f); },
      async buang(path) { wajibNota(); if (db.transaksi.some((t) => t.nota_path === path)) gagal('Foto ini masih dipakai.'); nota.delete(path); },
      async buangBanyak(daftar) { wajib('master_admin'); for (const p of daftar) { const t = db.transaksi.find((x) => x.nota_path === p); if (t && t.tanggal.slice(0, 4) < hariIni().slice(0, 4)) { nota.delete(p); notaHilang.add(p); } } },
    },
    async masukPin(pin) { if (pin !== db.pin) gagal('PIN salah. Tanyakan PIN terbaru kepada pengurus.'); setSesi({ peran: 'warga', nama: '' }); },
    async masukStaff(user, password) { const u = user.trim().toLowerCase().split('@')[0], a = db.staff.find((x) => x.username === u && x.password === password && x.aktif) || gagal('Username atau password salah.'); setSesi({ peran: a.peran, nama: a.nama, username: a.username }); },
    async keluar() { setSesi(null); },
    /** Mode Uji Coba: ganti sudut pandang tanpa login ulang. */
    sudut(s) { sesi = s; },
    async reset() { await seed(); isiTanda(); db.catatan_pengurus = []; lengkapiRonda(db); await isiStruktur(); await contohPbb(); },
  };
}
