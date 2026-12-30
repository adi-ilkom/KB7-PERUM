// Impor data warga dan backup .xlsx (SheetJS).
import { muat } from './cdn.js?v=20261230-12';
import { dua, waktuWIB, capWaktu, namaBulan, tgl, rangkumBulan, alamat, uraiRumah, kunciRumah, rapiBlok, rapiNomor } from './util.js?v=20261230-12';
import { KANTONG, bukuBesar, ketIpl, rekapBulan, tanggalSaldoBersih, hitungMulaiIpl, jepitMulai, statusIpl } from './logic.js?v=20261230-12';
import { bytesBlob, teksBlob } from './lawas.js?v=20261230-12';

const KOLOM = [['nama', 'Nama Kepala Keluarga', /^nama/], ['blok', 'Blok', /^blok$/], ['nomor', 'Nomor Rumah', /^((nomor|no\.?) ?rumah|nomor)$/], ['no_hp', 'No HP', /hp|telp|telepon|\bwa\b|whatsapp/], ['status', 'Status Hunian', /^status/],
  ['tanggal_masuk', 'Tanggal Masuk', /tanggal masuk|tgl masuk/], ['mulai_ipl', 'Mulai Wajib IPL', /mulai/]];
/** Format lama: blok dan nomor menyatu dalam satu kolom, mis. "No Rumah" berisi C5/12. */
const GABUNG = /^((no\.?|nomor) ?rumah.*|rumah|blok.*|alamat)$/;

export async function unduhTemplate(db) {
  await muat('xlsx'); const X = window.XLSX, wb = X.utils.book_new();
  // Warga yang alamatnya masih kosong ikut disiapkan supaya pengurus tinggal melengkapi lalu mengimpor lagi.
  const tanpa = db.warga.filter((w) => !w.no_rumah).map((w) => [w.nama, '', '', w.no_hp ?? '', w.status, w.tanggal_masuk ?? '', w.mulai_ipl ?? '']);
  const belum = [...tanpa, ...db.anggota.filter((a) => a.aktif && !a.warga).map((a) => { const m = a.nama.match(/^(.*?) (C\d+\/\d+)$/i); const r = uraiRumah(m?.[2]); return [m ? m[1] : a.nama, r?.blok || '', r?.nomor || '', '', 'Aktif', '', jepitMulai('', db)]; })];
  const ws = X.utils.aoa_to_sheet([KOLOM.map((k) => k[1]), ...belum]); ws['!cols'] = [28, 9, 14, 16, 14, 16, 17].map((wch) => ({ wch }));
  for (const k of Object.keys(ws)) if (k[0] !== '!') ws[k].z = '@';
  X.utils.book_append_sheet(wb, ws, 'Data Warga');
  const p = X.utils.aoa_to_sheet([['PETUNJUK PENGISIAN (sheet ini tidak ikut diimpor)'], [], ['Kolom', 'Cara mengisi', 'Contoh'], ['Nama Kepala Keluarga', 'Wajib untuk rumah Aktif', 'Nama Contoh'], ['Blok', 'Boleh kosong dulu. Cukup kodenya, tanpa kata Blok', 'C1'], ['Nomor Rumah', 'Boleh kosong dulu, bersama Blok. Tampil sebagai Blok C1 No. 11', '11'], ['No HP', 'Opsional, hanya terlihat pengurus', '081234567890'], ['Status Hunian', 'Aktif, Kosong, atau Pindah', 'Aktif'],
    ['Tanggal Masuk', 'Hanya untuk warga baru, kosongkan untuk warga lama. Format HH/BB/TTTT', '15/01/2027'], ['Mulai Wajib IPL', 'TTTT-BB. Boleh kosong: Januari 2027, atau dihitung dari Tanggal Masuk', '2027-02'], [], ['Rumah yang alamatnya sudah terdaftar akan diperbarui; kolom kosong tidak menghapus data lama. Warga yang alamatnya masih kosong dicocokkan lewat nama.'], ['Group ronda diatur di Menu Ronda. Anggota ronda yang namanya sama ditautkan otomatis.']]);
  p['!cols'] = [{ wch: 24 }, { wch: 60 }, { wch: 18 }]; X.utils.book_append_sheet(wb, p, 'Petunjuk'); X.writeFile(wb, 'Template-Data-Warga-Blok-C.xlsx');
}
const valid = (y, m, d) => { const t = new Date(Date.UTC(y, m - 1, d)); return t.getUTCMonth() === m - 1 && t.getUTCDate() === d ? `${y}-${dua(m)}-${dua(d)}` : null; };
export function bacaTanggal(v) {
  if (v === '' || v == null) return '';
  if (typeof v === 'number') { const d = window.XLSX.SSF.parse_date_code(v); return d ? valid(d.y, d.m, d.d) : null; }
  const s = String(v).trim(); let m;
  if ((m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/))) return valid(+m[1], +m[2], +m[3]);
  if ((m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/))) return valid(+m[3], +m[2], +m[1]);
  return null;
}
const bacaBulan = (v) => {
  if (v === '' || v == null) return ''; if (typeof v === 'number') return bacaTanggal(v)?.slice(0, 7) ?? null;
  const s = String(v).trim(); let m = s.match(/^(\d{4})[-/](\d{1,2})$/); if (m) return +m[2] >= 1 && +m[2] <= 12 ? `${m[1]}-${dua(m[2])}` : null;
  m = s.match(/^(\d{1,2})[-/](\d{4})$/); if (m) return +m[1] >= 1 && +m[1] <= 12 ? `${m[2]}-${dua(m[1])}` : null; return bacaTanggal(s)?.slice(0, 7) ?? null;
};
/** Baca & validasi file. Hasil: [{baris, data, galat[], lama}] */
export async function bacaImpor(file, db) {
  await muat('xlsx'); const X = window.XLSX, csv = /\.csv$/i.test(file.name);
  const wb = csv ? X.read(await teksBlob(file), { type: 'string', raw: true }) : X.read(await bytesBlob(file));
  const ws = wb.Sheets[wb.SheetNames.find((n) => /data warga/i.test(n)) || wb.SheetNames[0]], semua = X.utils.sheet_to_json(ws, { header: 1, raw: true, defval: '' });
  const iKepala = semua.findIndex((r) => r.some((c) => GABUNG.test(String(c).trim().toLowerCase())) && r.some((c) => /^nama/i.test(String(c).trim())));
  if (iKepala < 0) throw new Error('Baris judul kolom tidak ditemukan. Gunakan template yang disediakan (minimal kolom "Nama Kepala Keluarga", "Blok", dan "Nomor Rumah").');
  const kepala = semua[iKepala].map((c) => String(c).trim().toLowerCase()), idx = Object.fromEntries(KOLOM.map(([k, , re]) => [k, kepala.findIndex((h) => re.test(h))])), pisah = idx.blok >= 0 && idx.nomor >= 0, iGabung = pisah ? -1 : kepala.findIndex((h) => GABUNG.test(h)), punya = new Map(db.warga.filter((w) => w.no_rumah).map((w) => [kunciRumah(w.no_rumah), w])), rapi = (s) => String(s).trim().toLowerCase().replace(/\s+/g, ' '), terlihat = new Set(), hasil = [];
  semua.slice(iKepala + 1).forEach((r, i) => {
    if (r.every((c) => String(c).trim() === '')) return; const v = (k) => idx[k] < 0 ? '' : typeof r[idx[k]] === 'string' ? r[idx[k]].trim() : r[idx[k]], galat = [];
    const asal = pisah ? uraiRumah(v('blok')) ? String(v('blok')) : [rapiBlok(v('blok')), rapiNomor(v('nomor'))].filter(Boolean).join('/') : String(r[iGabung]).trim(), no_rumah = kunciRumah(asal), senama = db.warga.filter((w) => rapi(w.nama) === rapi(v('nama'))), calon = asal ? senama.filter((w) => !w.no_rumah) : senama, lama = asal && punya.get(no_rumah) || (v('nama') && calon.length === 1 ? calon[0] : undefined); let hp = String(v('no_hp')).replace(/[^\d+]/g, ''); if (/^8\d{7,}/.test(hp)) hp = '0' + hp;
    const st = String(v('status')), status = st ? { aktif: 'Aktif', kosong: 'Kosong', pindah: 'Pindah' }[st.toLowerCase()] : lama?.status || 'Aktif'; if (!status) galat.push(`Status "${st}" tidak dikenal`);
    const masuk = bacaTanggal(v('tanggal_masuk')); if (masuk === null) galat.push('Tanggal masuk tidak valid'); const mulai = bacaBulan(v('mulai_ipl')); if (mulai === null) galat.push('Mulai wajib IPL tidak valid');
    const nama = String(v('nama')) || lama?.nama || ''; if (!asal) { if (!nama) galat.push('Nama dan alamat kosong'); else if (senama.length > 1) galat.push(`Ada ${senama.length} warga bernama ${nama}, isi alamatnya`); } else if (!uraiRumah(asal)) galat.push(`Alamat "${asal}" tidak lengkap (perlu Blok dan Nomor Rumah)`); else if (terlihat.has(no_rumah)) galat.push('Alamat ganda di file'); if (asal) terlihat.add(no_rumah); if (lama) { if (terlihat.has(lama)) galat.push('Warga ini tercatat dua kali di file'); terlihat.add(lama); } if (status === 'Aktif' && !nama) galat.push('Nama kosong');
    hasil.push({ baris: iKepala + 2 + i, galat, lama, data: { id: lama?.id || '', no_rumah: no_rumah || lama?.no_rumah || '', nama, no_hp: hp || lama?.no_hp || '', status, tanggal_masuk: masuk || lama?.tanggal_masuk || null,
      mulai_ipl: jepitMulai(mulai || (masuk ? hitungMulaiIpl(masuk) : lama?.mulai_ipl), db), grup_ronda: lama?.grup_ronda || null } });
  });
  if (!hasil.length) throw new Error('File tidak berisi baris data.'); return hasil;
}
/** Rekapan akhir bulan: Kas Blok C dan Kas Ronda di lembar terpisah. Angkanya dari rekapBulan, sama dengan layar dan PDF. */
export async function excelRekapan(db, bulan) {
  await muat('xlsx'); const X = window.XLSX, wb = X.utils.book_new(), r = rekapBulan(db, bulan), nama = namaBulan(bulan), awal = bulan === db.settings.periode_mulai ? `Saldo Bersih ${tgl(tanggalSaldoBersih(db))}` : 'Saldo Awal Bulan';
  const lembar = (judul, isi, lebar) => { const ws = X.utils.aoa_to_sheet(isi); ws['!cols'] = lebar.map((wch) => ({ wch })); for (const k of Object.keys(ws)) if (k[0] !== '!' && ws[k].t === 'n') ws[k].z = '#,##0'; X.utils.book_append_sheet(wb, ws, judul); };
  const baris = (e) => [e.tanggal, e.ket, e.penerima || '', e.jumlah], jml = (d) => d.reduce((a, e) => a + e.jumlah, 0), kepala = ['Tanggal', 'Keterangan', 'Diserahkan ke', 'Jumlah (Rp)'], lebar = [14, 52, 28, 16];
  lembar('Kas Blok C', [[`REKAPAN KAS BLOK C, ${nama.toUpperCase()}`], [], kepala, ['', awal, '', r.awal], [], ['PEMASUKAN'], ['', `IPL masuk (${r.ipl.rumah} rumah)`, '', r.ipl.jumlah], ...r.lain.map(baris), ['', 'Total Pemasukan', '', r.masuk], [], ['PENGELUARAN'],
    ...r.tagihan.flatMap((t) => t.daftar.length ? t.daftar.map(baris) : [['', `${t.nama} (${t.bayar ? 'sudah lunas' : 'belum dibayar'})`, '', 0]]), ...r.operasional.map(baris), ['', 'Total Operasional', '', jml(r.operasional)], ['', 'Total Pengeluaran', '', r.keluar], [], ['', 'Saldo Akhir Bulan', '', r.akhir]], lebar);
  lembar('Kas Ronda', [[`REKAPAN KAS RONDA, ${nama.toUpperCase()} (terpisah dari Kas Blok C)`], [], kepala, ['', db.kompensasi_siap ? 'Saldo Awal Bulan' : awal, '', r.ronda.awal], ...r.ronda.daftarMasuk.map(baris), ['', 'Total Masuk', '', r.ronda.masuk], ...r.ronda.daftarKeluar.map(baris), ['', 'Total Keluar', '', r.ronda.keluar], ['', 'Saldo Akhir Bulan', '', r.ronda.akhir]], lebar);
  lembar('IPL Masuk', [['Tanggal Bayar', 'Alamat', 'Nama', 'Bulan IPL', 'Jumlah (Rp)', 'No. Kuitansi'], ...r.ipl.daftar.filter((e) => !e.batal).map((e) => [e.tanggal, e.no_rumah ? alamat(e.no_rumah) : '', e.nama, rangkumBulan(e.bulan), e.jumlah, e.id])], [14, 18, 28, 22, 14, 20]);
  X.writeFile(wb, `Rekapan-Kas-Blok-C-${bulan}.xlsx`); return wb;
}
export async function backupExcel(db, hariIni) {
  await muat('xlsx'); const X = window.XLSX, wb = X.utils.book_new();
  const lembar = (nama, kepala, baris) => { const ws = X.utils.aoa_to_sheet([kepala, ...baris]); ws['!cols'] = kepala.map((k, i) => ({ wch: Math.min(48, Math.max(k.length, ...baris.slice(0, 200).map((b) => String(b[i] ?? '').length)) + 2) })); ws['!autofilter'] = { ref: X.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: baris.length, c: kepala.length - 1 } }) }; X.utils.book_append_sheet(wb, ws, nama); };
  lembar('Warga', ['Nama Kepala Keluarga', 'Blok', 'Nomor Rumah', 'Alamat Lengkap', 'No HP', 'Status Hunian', 'Tanggal Masuk', 'Mulai Wajib IPL', 'Status Ronda', 'Group Ronda'], db.warga.map((w) => { const r = uraiRumah(w.no_rumah); return [w.nama, r?.blok || w.no_rumah || '', r?.nomor || '', w.no_rumah ? alamat(w.no_rumah) : '', w.no_hp ?? '', w.status, w.tanggal_masuk ?? '', w.mulai_ipl ?? '', w.wajib_ronda ? 'Wajib Ronda' : 'Bebas Ronda', w.grup_ronda ?? '']; }));
  lembar('Transaksi', ['Tanggal', 'Kas', 'Jenis', 'Kategori', 'Keterangan', 'Diserahkan ke', 'Jumlah', 'Status', 'Dicatat', 'Dicatat oleh'], bukuBesar(db).map((e) => [e.tanggal, KANTONG[e.dana].nama, e.jenis === 'masuk' ? 'Masuk' : 'Keluar', e.kategori, e.ket || `${ketIpl(e)} (${e.id})`, e.penerima || '', e.jumlah * (e.jenis === 'masuk' ? 1 : -1), e.batal ? 'Dibatalkan karena salah input' : 'Sah', e.dicatat ? capWaktu(e.dicatat) : '', e.oleh]));
  lembar('IPL', ['No Kuitansi', 'Alamat', 'Nama', 'Bulan IPL', 'Tanggal Bayar', 'Nominal', 'Metode', 'Catatan', 'Status', 'Dicatat', 'Dicatat oleh'], db.ipl.map((i) => [i.no_kuitansi, i.no_rumah ? alamat(i.no_rumah) : '', i.nama, i.bulan, i.tanggal_bayar, i.nominal, i.metode, i.catatan, i.dibatalkan_pada ? 'Dibatalkan karena salah input' : i.termasuk_saldo_awal ? 'Lunas, termasuk Saldo Bersih' : 'Lunas', i.dibuat_pada ? capWaktu(i.dibuat_pada) : '', i.dicatat_oleh]));
  const tahun = [...new Set([hariIni.slice(0, 4), ...db.ipl.map((i) => i.bulan.slice(0, 4))])].sort(), nama = { lunas: 'Lunas', menunggak: 'Menunggak', belum: 'Belum jatuh tempo', netral: '-' };
  for (const t of tahun) lembar(`Matriks IPL ${t}`, ['Alamat', 'Nama', ...Array.from({ length: 12 }, (_, i) => `${t}-${dua(i + 1)}`)], db.warga.map((w) => [w.no_rumah ? alamat(w.no_rumah) : '', w.nama, ...Array.from({ length: 12 }, (_, i) => nama[statusIpl(db, w, `${t}-${dua(i + 1)}`, hariIni)])]));
  const setoran = new Map(db.setoran.map((s) => [s.absensi_id, s])), susulan = new Map(db.transaksi.filter((t) => t.absensi_id && !t.dibatalkan_pada).map((t) => [t.absensi_id, t]));
  lembar('Ronda', ['Tanggal', 'Group', 'Nama', 'Status', 'Catatan', 'Kompensasi', 'Bagian Kas Ronda', 'Status Setoran', 'Tanggal Terima', 'Dicatat Oleh'], db.absensi.map((a) => { const s = setoran.get(a.id), t = a.status_asal && susulan.get(a.id); return [a.tanggal, a.grup, a.nama, a.status_asal ? `Kompensasi (Susulan, semula ${a.status_asal})` : a.status, a.catatan, a.nominal_kompensasi || s?.nominal || '', t?.jumlah ?? s?.nominal ?? '', t ? 'Susulan, langsung diterima' : s?.status ?? '', t?.tanggal ?? s?.tanggal_terima ?? '', a.dicatat_oleh ?? '']; }));
  lembar('Catatan Ronda', ['Tanggal', 'Catatan Umum', 'Dicatat Oleh', 'Waktu', 'Dikoreksi Oleh'], db.ronda_malam.map((m) => [m.tanggal, m.catatan_umum, m.diisi_oleh, m.diisi_pada ? waktuWIB(m.diisi_pada) : '', m.dikoreksi_oleh || '']));
  lembar('Anggota Ronda', ['Group', 'Nama', 'Alamat', 'Ketua', 'Catatan', 'Aktif'], db.anggota.map((a) => [a.grup, a.nama, a.warga?.no_rumah ? alamat(a.warga.no_rumah) : '', a.is_ketua ? 'Ya' : '', a.catatan, a.aktif ? 'Ya' : 'Tidak']));
  lembar('Kegiatan', ['Tanggal', 'Judul', 'Lokasi', 'Keterangan', 'Estimasi', 'Realisasi'], db.kegiatan.map((k) => [k.tanggal, k.judul, k.lokasi, k.keterangan, k.estimasi, k.realisasi]));
  lembar('Video', ['Tanggal', 'Judul', 'Deskripsi', 'Link'], db.video.map((v) => [v.tanggal, v.judul, v.deskripsi, `https://youtu.be/${v.youtube_id}`]));
  lembar('Rincian IPL', ['Berlaku Mulai', 'Pos', 'Nominal', 'Jenis Iuran', 'Keterangan', 'Catatan'], db.rincian_ipl.flatMap((r) => r.pos.map((p) => [r.berlaku_mulai, p.nama, p.nominal, { kas: 'Operasional & Keamanan', sampah: 'Sampah', rukem: 'Rukem' }[p.kantong], p.keterangan, r.catatan])));
  lembar('Pengaturan', ['Kunci', 'Nilai'], Object.entries(db.settings).filter(([k]) => !k.startsWith('ipl_') && !['monitor_kapasitas', 'anti_dobel', 'tema_warna', 'sapaan_aktif', 'sapaan_teks'].includes(k)).map(([k, v]) => [k, v]));
  X.writeFile(wb, `Backup-Blok-C-${hariIni}.xlsx`); return wb;
}
