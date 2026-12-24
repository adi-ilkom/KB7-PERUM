// Impor data warga dan backup .xlsx (SheetJS).
import { muat } from './cdn.js';
import { dua } from './util.js';
import { KANTONG, POS, bukuBesar, hitungMulaiIpl, statusIpl } from './logic.js';

const KOLOM = [['no_rumah', 'No Rumah', /^(no\.? ?rumah|nomor rumah.*|rumah|blok.*|no\.? ?rumah.*)$/], ['nama', 'Nama Kepala Keluarga', /^nama/], ['no_hp', 'No HP', /(hp|telp|telepon|wa|whatsapp)/], ['status', 'Status Hunian', /^status/],
  ['tanggal_masuk', 'Tanggal Masuk', /tanggal masuk|tgl masuk/], ['mulai_ipl', 'Mulai Wajib IPL', /mulai/], ['grup_ronda', 'Group Ronda', /gr(o)?up/]];

export async function unduhTemplate(db) {
  await muat('xlsx'); const X = window.XLSX, wb = X.utils.book_new();
  // Anggota ronda yang belum punya nomor rumah ikut disiapkan supaya bendahara tinggal melengkapi.
  const belum = db.anggota.filter((a) => a.aktif && !a.warga_id).map((a) => { const m = a.nama.match(/^(.*?) (C\d+\/\d+)$/i); return [m ? m[2] : '', m ? m[1] : a.nama, '', 'Aktif', '', db.settings.periode_mulai, a.grup]; });
  const ws = X.utils.aoa_to_sheet([KOLOM.map((k) => k[1]), ...belum]); ws['!cols'] = [12, 28, 16, 14, 16, 17, 13].map((wch) => ({ wch }));
  for (const k of Object.keys(ws)) if (k[0] !== '!') ws[k].z = '@';
  X.utils.book_append_sheet(wb, ws, 'Data Warga');
  const p = X.utils.aoa_to_sheet([['PETUNJUK PENGISIAN (sheet ini tidak ikut diimpor)'], [], ['Kolom', 'Cara mengisi', 'Contoh'], ['No Rumah', 'Wajib dan unik', 'C5/12'], ['Nama Kepala Keluarga', 'Wajib untuk rumah Aktif', 'Nama Contoh'], ['No HP', 'Opsional, hanya terlihat pengurus', '081234567890'], ['Status Hunian', 'Aktif, Kosong, atau Pindah', 'Aktif'],
    ['Tanggal Masuk', 'Opsional. Format HH/BB/TTTT', '15/01/2027'], ['Mulai Wajib IPL', 'TTTT-BB. Boleh kosong: dihitung otomatis dari Tanggal Masuk', '2027-02'], ['Group Ronda', 'A sampai H, atau Tidak Ada', 'A'], [], ['Rumah yang nomornya sudah terdaftar akan diperbarui; kolom kosong tidak menghapus data lama.']]);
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
  const wb = csv ? X.read(await file.text(), { type: 'string', raw: true }) : X.read(await file.arrayBuffer());
  const ws = wb.Sheets[wb.SheetNames.find((n) => /data warga/i.test(n)) || wb.SheetNames[0]], semua = X.utils.sheet_to_json(ws, { header: 1, raw: true, defval: '' });
  const iKepala = semua.findIndex((r) => r.some((c) => KOLOM[0][2].test(String(c).trim().toLowerCase())) && r.some((c) => /^nama/i.test(String(c).trim())));
  if (iKepala < 0) throw new Error('Baris judul kolom tidak ditemukan. Gunakan template yang disediakan (minimal kolom "No Rumah" dan "Nama").');
  const kepala = semua[iKepala].map((c) => String(c).trim().toLowerCase()), idx = Object.fromEntries(KOLOM.map(([k, , re]) => [k, kepala.findIndex((h) => re.test(h))])), punya = new Map(db.warga.map((w) => [w.no_rumah, w])), terlihat = new Set(), hasil = [];
  semua.slice(iKepala + 1).forEach((r, i) => {
    if (r.every((c) => String(c).trim() === '')) return; const v = (k) => idx[k] < 0 ? '' : typeof r[idx[k]] === 'string' ? r[idx[k]].trim() : r[idx[k]], galat = [];
    const no_rumah = String(v('no_rumah')).toUpperCase().replace(/\s/g, ''), lama = punya.get(no_rumah); let hp = String(v('no_hp')).replace(/[^\d+]/g, ''); if (/^8\d{7,}/.test(hp)) hp = '0' + hp;
    const st = String(v('status')), status = st ? { aktif: 'Aktif', kosong: 'Kosong', pindah: 'Pindah' }[st.toLowerCase()] : lama?.status || 'Aktif'; if (!status) galat.push(`Status "${st}" tidak dikenal`);
    const masuk = bacaTanggal(v('tanggal_masuk')); if (masuk === null) galat.push('Tanggal masuk tidak valid'); const mulai = bacaBulan(v('mulai_ipl')); if (mulai === null) galat.push('Mulai wajib IPL tidak valid');
    const g = String(v('grup_ronda')).toUpperCase().replace(/^GROUP\s*/, ''); if (g && !/^[A-H]$/.test(g) && !/^(TIDAK ADA|-)$/.test(g)) galat.push(`Group "${g}" tidak dikenal`);
    const nama = String(v('nama')) || lama?.nama || ''; if (!no_rumah) galat.push('Nomor rumah kosong'); else if (terlihat.has(no_rumah)) galat.push('Nomor rumah ganda di file'); terlihat.add(no_rumah); if (status === 'Aktif' && !nama) galat.push('Nama kosong');
    hasil.push({ baris: iKepala + 2 + i, galat, lama, data: { id: lama?.id || '', no_rumah, nama, no_hp: hp || lama?.no_hp || '', status, tanggal_masuk: masuk || lama?.tanggal_masuk || null,
      mulai_ipl: mulai || (masuk ? hitungMulaiIpl(masuk) : lama?.mulai_ipl || db.settings.periode_mulai), grup_ronda: /^[A-H]$/.test(g) ? g : g ? null : lama?.grup_ronda || null } });
  });
  if (!hasil.length) throw new Error('File tidak berisi baris data.'); return hasil;
}
export async function backupExcel(db, hariIni) {
  await muat('xlsx'); const X = window.XLSX, wb = X.utils.book_new();
  const lembar = (nama, kepala, baris) => { const ws = X.utils.aoa_to_sheet([kepala, ...baris]); ws['!cols'] = kepala.map((k, i) => ({ wch: Math.min(48, Math.max(k.length, ...baris.slice(0, 200).map((b) => String(b[i] ?? '').length)) + 2) })); ws['!autofilter'] = { ref: X.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: baris.length, c: kepala.length - 1 } }) }; X.utils.book_append_sheet(wb, ws, nama); };
  lembar('Warga', KOLOM.map((k) => k[1]), db.warga.map((w) => KOLOM.map(([k]) => w[k] ?? '')));
  lembar('Transaksi', ['Tanggal', 'Jenis', 'Kategori', 'Keterangan', ...POS.map((k) => KANTONG[k].nama), 'Jumlah', 'Dicatat oleh'], bukuBesar(db).map((e) => { const t = e.jenis === 'masuk' ? 1 : -1; return [e.tanggal, e.jenis === 'masuk' ? 'Masuk' : 'Keluar', e.kategori, e.ket || `IPL ${e.no_rumah} ${e.nama}: ${e.bulan.join(', ')} (${e.id})`, ...POS.map((k) => (e.pos[k] || 0) * t), e.jumlah * t, e.oleh]; }));
  lembar('IPL', ['No Kuitansi', 'No Rumah', 'Nama', 'Bulan IPL', 'Tanggal Bayar', 'Nominal', 'Porsi Kas', 'Porsi Sampah', 'Porsi Rukem', 'Metode', 'Catatan', 'Dicatat oleh'], db.ipl.map((i) => [i.no_kuitansi, i.no_rumah, i.nama, i.bulan, i.tanggal_bayar, i.nominal, i.kas, i.sampah, i.rukem, i.metode, i.catatan, i.dicatat_oleh]));
  const tahun = [...new Set([hariIni.slice(0, 4), ...db.ipl.map((i) => i.bulan.slice(0, 4))])].sort(), nama = { lunas: 'Lunas', menunggak: 'Menunggak', belum: 'Belum jatuh tempo', netral: '-' };
  for (const t of tahun) lembar(`Matriks IPL ${t}`, ['No Rumah', 'Nama', ...Array.from({ length: 12 }, (_, i) => `${t}-${dua(i + 1)}`)], db.warga.map((w) => [w.no_rumah, w.nama, ...Array.from({ length: 12 }, (_, i) => nama[statusIpl(db, w, `${t}-${dua(i + 1)}`, hariIni)])]));
  const setoran = new Map(db.setoran.map((s) => [s.absensi_id, s]));
  lembar('Ronda', ['Tanggal', 'Group', 'Nama', 'Status', 'Catatan', 'Kompensasi', 'Status Setoran', 'Tanggal Terima'], db.absensi.map((a) => { const s = setoran.get(a.id); return [a.tanggal, a.grup, a.nama, a.status, a.catatan, s?.nominal ?? '', s?.status ?? '', s?.tanggal_terima ?? '']; }));
  lembar('Anggota Ronda', ['Group', 'Nama', 'Ketua', 'Catatan', 'Aktif'], db.anggota.map((a) => [a.grup, a.nama, a.is_ketua ? 'Ya' : '', a.catatan, a.aktif ? 'Ya' : 'Tidak']));
  lembar('Kegiatan', ['Tanggal', 'Judul', 'Lokasi', 'Keterangan', 'Estimasi', 'Realisasi'], db.kegiatan.map((k) => [k.tanggal, k.judul, k.lokasi, k.keterangan, k.estimasi, k.realisasi]));
  lembar('Video', ['Tanggal', 'Judul', 'Deskripsi', 'Link'], db.video.map((v) => [v.tanggal, v.judul, v.deskripsi, `https://youtu.be/${v.youtube_id}`]));
  lembar('Pengaturan', ['Kunci', 'Nilai'], Object.entries(db.settings).map(([k, v]) => [k, v]));
  X.writeFile(wb, `Backup-Blok-C-${hariIni}.xlsx`); return wb;
}
