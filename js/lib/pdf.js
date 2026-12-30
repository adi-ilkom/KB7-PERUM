// Ekspor PDF resmi di sisi klien: kop surat, tabel, blok tanda tangan.
import { muat } from './cdn.js?v=20261230-12';
import { rp, tgl, tglPendek, tglHari, namaBulan, rangkumBulan, hariIniWIB, akhirBulan, bulanDari, alamat, kunciRumah, namaRumah, capWaktu, kini } from './util.js?v=20261230-12';
import { STATUS_RONDA, ringkasTahun, mutasiTahun, rekapBulan, rekapIpl, iplDari, ketIpl, tanggalSaldoBersih, petugasMalam, malamRonda, rekapMalam, aturanKompensasi, grupPada, rekapRonda, persen, SYARAT_LENCANA, KET_JATAH, malamJadwal, liburPada, sebabLibur, jadwalPada, jadwalAktif, anggotaPada, terkunci, wajibIpl, malamHari, kapanRonda, jamRonda, daftarStatusIpl } from './logic.js?v=20261230-12';
import { barisBagi, pencatat } from './laporan-ronda.js?v=20261230-12';
import { akhirDari } from './lawas.js?v=20261230-12';

const NAVY = [13, 36, 71], EMAS = [201, 154, 46], HIJAU = [20, 90, 50], MERAH = [176, 32, 32], ABU = [90, 100, 115];
const KREDIT = 'Dicetak dari blokc.adiputra.org • Dikembangkan dan dibuat oleh Adiputra Digital Studio (adiputra.org)';
/** Halaman pertama sudah ber-kop; halaman berikutnya memakai baris identitas ini. */
const IDENTITAS = 'Perumahan Kutabumi 7 Astina Blok C, RT 002/RW 016, Sukatani, Rajeg, Kab. Tangerang 15540';
let logo;
/** Logo dikecilkan di atas dasar putih supaya file PDF tetap ringan. */
async function muatLogo() {
  if (logo) return logo;
  const img = new Image(); img.src = 'assets/logo-blok-c.png'; await img.decode();
  const c = document.createElement('canvas'); c.width = c.height = 320; const x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, 320, 320); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, 320, 320);
  return logo = c.toDataURL('image/jpeg', .92);
}
async function dokumen(db, opsi = {}) {
  await muat('jspdf'); await muat('autotable'); const gambar = await muatLogo();
  const doc = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4', compress: true, ...opsi });
  const W = doc.internal.pageSize.getWidth(), kecil = opsi.format === 'a5', m = kecil ? 10 : 14, s = db.settings, L = kecil ? 18 : 24;
  doc.addImage(gambar, 'JPEG', m, kecil ? 7 : 9, L, L, 'logo', 'FAST');
  const tengah = (W + m + L - m) / 2, lebar = W - 2 * m - L - 4; let y = kecil ? 12 : 15;
  doc.setFont('helvetica', 'bold').setTextColor(...NAVY).setFontSize(kecil ? 13 : 16).text(s.kop_nama, tengah, y, { align: 'center' });
  doc.setFontSize(kecil ? 10.5 : 12.5).text(s.kop_blok, tengah, y += kecil ? 5 : 6.5, { align: 'center' });
  doc.setFont('helvetica', 'normal').setTextColor(60, 70, 85).setFontSize(kecil ? 7.5 : 9); const alamat = doc.splitTextToSize(s.kop_alamat, lebar);
  doc.text(alamat, tengah, y += kecil ? 4.5 : 5.5, { align: 'center' });
  y = (kecil ? 7 : 9) + L + 3;
  doc.setDrawColor(...NAVY).setLineWidth(.9).line(m, y, W - m, y); doc.setDrawColor(...EMAS).setLineWidth(.4).line(m, y + 1.3, W - m, y + 1.3);
  return { doc, W, H: doc.internal.pageSize.getHeight(), m, y: y + (kecil ? 8.5 : 10) };
}
function judul(c, teks, sub) {
  c.doc.setFont('helvetica', 'bold').setFontSize(13).setTextColor(...NAVY).text(teks, c.W / 2, c.y, { align: 'center' });
  if (sub) c.doc.setFont('helvetica', 'normal').setFontSize(10).setTextColor(...ABU).text(sub, c.W / 2, c.y += 5.5, { align: 'center' });
  c.y += 7;
}
function tabel(c, judulTabel, head, body, opsi = {}) {
  const { doc } = c;
  // Judul kolom mengikuti perataan isinya.
  head = head.map((content, i) => ({ content, styles: { halign: opsi.columnStyles?.[i]?.halign || opsi.headStyles?.halign || 'left' } }));
  if (judulTabel) { if (c.y > c.H - 45) { doc.addPage(); c.y = 16; } doc.setFont('helvetica', 'bold').setFontSize(10.5).setTextColor(...NAVY).text(judulTabel, c.m, c.y); c.y += 2.5; }
  doc.autoTable({ startY: c.y, head: [head], body, theme: 'grid', margin: { left: c.m, right: c.m, top: 16, bottom: 18 }, rowPageBreak: 'avoid', showFoot: 'lastPage',
    styles: { font: 'helvetica', fontSize: 8.5, cellPadding: 1.7, lineColor: [205, 212, 222], lineWidth: .15, textColor: [30, 41, 59], fillColor: false },
    headStyles: { fillColor: NAVY, textColor: 255, fontStyle: 'bold', lineColor: NAVY }, footStyles: { fillColor: [255, 255, 255], textColor: NAVY, fontStyle: 'bold' }, ...opsi });
  c.y = doc.lastAutoTable.finalY + 8;
}
const catatan = (c, teks) => { const { doc } = c; doc.setFont('helvetica', 'normal').setFontSize(8.5).setTextColor(...ABU); const b = doc.splitTextToSize(teks, c.W - 2 * c.m); if (c.y + b.length * 4 > c.H - 20) { doc.addPage(); c.y = 16; } doc.text(b, c.m, c.y); c.y += b.length * 4 + 4; };
function tandaTangan(c, db, peran, tanggal) {
  const { doc, W, H, m } = c, s = db.settings, kecil = H < 160, tinggi = kecil ? 30 : 42;
  if (c.y + tinggi > H - (kecil ? 9 : 16)) { doc.addPage(); c.y = 20; }
  const x1 = m + (W - 2 * m) * .22, x2 = W - m - (W - 2 * m) * .22, f = kecil ? 8.5 : 10, y = c.y, jarak = kecil ? 15 : 22;
  const nama = peran === 'Keamanan' ? s.nama_ketua_ronda : s.nama_bendahara; doc.setFont('helvetica', 'normal').setFontSize(f).setTextColor(30, 41, 59);
  const tulis = (x, a, b, n) => {
    doc.setFont('helvetica', 'normal').text(a, x, y + 5, { align: 'center' }); doc.text(b, x, y + 9.5, { align: 'center' });
    doc.setFont('helvetica', 'bold').text(n || '....................', x, y + 9.5 + jarak, { align: 'center' });
    if (n) { const l = doc.getTextWidth(n) / 2; doc.setDrawColor(30, 41, 59).setLineWidth(.25).line(x - l, y + 10.5 + jarak, x + l, y + 10.5 + jarak); }
  };
  doc.text(`Tangerang, ${tgl(tanggal)}`, x2, y, { align: 'center' });
  tulis(x1, 'Mengetahui,', 'Ketua RT 002', s.nama_ketua_rt); tulis(x2, 'Dibuat oleh,', peran, nama); c.y += tinggi;
}
function simpan(c, nama) {
  const { doc, W, H, m } = c, n = doc.getNumberOfPages();
  for (let i = 1; i <= n; i++) { doc.setPage(i); doc.setFont('helvetica', 'normal').setFontSize(7).setTextColor(130, 138, 150); doc.text(KREDIT, m, H - 6); if (i > 1) doc.setFont('helvetica', 'bold').setTextColor(...ABU).text(IDENTITAS, m, H - 9.5).setFont('helvetica', 'normal').setTextColor(130, 138, 150); doc.text(`${tglPendek(hariIniWIB())}  |  Halaman ${i} dari ${n}`, W - m, H - 6, { align: 'right' }); }
  doc.setProperties({ title: nama, author: 'Pengurus Blok C RT 002/RW 016' }); doc.save(nama + '.pdf'); return doc;
}
const kanan = (...i) => Object.fromEntries(i.map((k) => [k, { halign: 'right' }]));
const warnai = (kolom, peta) => (d) => { if (d.section === 'body' && d.column.index === kolom && peta[d.cell.raw]) { d.cell.styles.textColor = peta[d.cell.raw]; d.cell.styles.fontStyle = 'bold'; } };

/** Daftar warga per status IPL dari kotak di Beranda. Isinya dari daftarStatusIpl, sama dengan panelnya. */
export async function pdfStatusIpl(db, jenis, bulan, hariIni) {
  const d = daftarStatusIpl(db, jenis, bulan, hariIni); if (!d.length) throw new Error('Tidak ada warga pada daftar ini.');
  const c = await dokumen(db), nama = { lunas: 'Lunas', menunggak: 'Menunggak', belum: 'Belum Bayar' }[jenis], total = d.reduce((a, x) => a + x.nominal, 0);
  judul(c, `Daftar Warga ${nama} IPL — ${namaBulan(bulan)}`, `Dicetak ${capWaktu(kini())} • ${d.length} rumah`);
  tabel(c, '', ['No', 'Blok / No', 'Nama Warga', 'Keterangan'], d.map((x) => [x.no, alamat(x.no_rumah), x.nama, x.ket]), { columnStyles: { 0: { cellWidth: 11, halign: 'right' }, 1: { cellWidth: 34 }, 2: { cellWidth: 52 } },
    foot: [[{ content: jenis === 'lunas' ? `Total: ${d.length} rumah sudah lunas` : `Total: ${d.length} rumah • Total Belum Terbayar: ${rp(total)}`, colSpan: 4 }]] });
  return simpan(c, `IPL-${nama}-${namaBulan(bulan)}`.replace(/ /g, '-'));
}

// 1. Laporan kas & rekap IPL bulanan, dan laporan keuangan tahunan
/** Bulan pertama dibuka dengan saldo bersih, bukan pindahan bulan sebelumnya. */
const labelAwal = (db, bulan) => bulan === db.settings.periode_mulai ? `Saldo Bersih ${tgl(tanggalSaldoBersih(db))}` : 'Saldo Awal Bulan';
export async function pdfLaporanBulanan(db, bulan, hariIni) {
  const c = await dokumen(db), r = rekapBulan(db, bulan), tanggal = bulan < bulanDari(hariIni) ? akhirBulan(bulan) : hariIni;
  judul(c, 'LAPORAN KAS & REKAP IPL BULANAN', `Periode ${namaBulan(bulan)} — ${terkunci(db, bulan) ? 'Buku sudah ditutup' : `Buku masih terbuka, posisi per ${tgl(tanggal)}`}`);
  const ka = (n) => ({ content: rp(n), styles: { halign: 'right' } }), tebal = (teks, n) => [{ content: teks, colSpan: 3, styles: { fontStyle: 'bold', textColor: NAVY, fillColor: [238, 243, 251] } }, { content: rp(n), styles: { halign: 'right', fontStyle: 'bold', textColor: NAVY, fillColor: [238, 243, 251] } }];
  const lebar = { 0: { cellWidth: 26 }, 2: { cellWidth: 40 }, 3: { cellWidth: 32, halign: 'right' } }, baris = (e) => [tglPendek(e.tanggal), e.ket, e.penerima || '-', rp(e.jumlah)], kepala = ['Tanggal', 'Keterangan', 'Diserahkan ke', 'Jumlah'], awal = labelAwal(db, bulan);
  tabel(c, 'A. Rekapan Kas Blok C', ['Keterangan', 'Jumlah'], [[awal, rp(r.awal)], [`IPL masuk (${r.ipl.rumah} rumah)`, rp(r.ipl.jumlah)], ['Pemasukan lain', rp(r.masuk - r.ipl.jumlah)], ...r.tagihan.map((t) => [`Bayar ${t.nama}${t.daftar.length ? '' : t.bayar ? ' (sudah lunas)' : ' (belum dibayar)'}`, t.jumlah ? `- ${rp(t.jumlah)}` : rp(0)]), ['Pengeluaran operasional', r.operasional.length ? `- ${rp(r.operasional.reduce((a, e) => a + e.jumlah, 0))}` : rp(0)]],
    { columnStyles: { 1: { halign: 'right', cellWidth: 42 } }, foot: [['Saldo Akhir Bulan', ka(r.akhir)]] });
  const keluar = [...r.tagihan.flatMap((t) => t.daftar), ...r.operasional];
  tabel(c, 'B. Rincian Kas Blok C', kepala, [tebal(awal, r.awal), ['-', `Total IPL masuk (${r.ipl.rumah} rumah)`, '-', rp(r.ipl.jumlah)], ...r.lain.map(baris), tebal('Total Pemasukan', r.masuk), ...keluar.map(baris), tebal('Total Pengeluaran', r.keluar)], { columnStyles: lebar, foot: [[{ content: 'Saldo Akhir Bulan', colSpan: 3 }, ka(r.akhir)]] });
  tabel(c, 'C. Kas Ronda (terpisah, bukan uang Kas Blok C)', kepala, [tebal(db.kompensasi_siap ? 'Saldo Awal Bulan' : awal, r.ronda.awal), ...r.ronda.daftarMasuk.map(baris), tebal('Total Masuk', r.ronda.masuk), ...r.ronda.daftarKeluar.map(baris), tebal('Total Keluar', r.ronda.keluar)], { columnStyles: lebar, foot: [[{ content: 'Saldo Akhir Kas Ronda', colSpan: 3 }, ka(r.ronda.akhir)]] });
  const q = rekapIpl(db, bulan, hariIni), label = (w) => iplDari(db, w, bulan) ? 'Lunas' : !wajibIpl(db, w, bulan) ? (w.status === 'Aktif' ? 'Belum wajib' : w.status) : q.menunggak.includes(w) ? 'Menunggak' : 'Belum jatuh tempo';
  tabel(c, `D. Rekap IPL ${namaBulan(bulan)}: ${q.lunas.length} lunas, ${q.menunggak.length} menunggak, ${q.belum.length} belum jatuh tempo`, ['No', 'Alamat', 'Nama', 'Status', 'Tgl Bayar', 'Nominal', 'No. Kuitansi'],
    db.warga.map((w, i) => { const p = iplDari(db, w, bulan); return [i + 1, w.no_rumah ? alamat(w.no_rumah) : '-', p?.nama || w.nama || '-', label(w), p && !p.termasuk_saldo_awal ? tglPendek(p.tanggal_bayar) : '-', !p ? '-' : p.termasuk_saldo_awal ? 'Sebelum pembukuan' : rp(p.nominal), p?.no_kuitansi || '-']; }),
    { columnStyles: { 0: { halign: 'center', cellWidth: 10 }, ...kanan(5) }, didParseCell: warnai(3, { Lunas: HIJAU, Menunggak: MERAH }) });
  tandaTangan(c, db, 'Bendahara', tanggal); return simpan(c, `Laporan-Kas-IPL-${bulan}`);
}

/** Laporan setahun ala rekening koran: saldo pindahan, mutasi dengan saldo berjalan, saldo akhir. Angkanya dari sumber yang sama dengan layar. */
export async function pdfLaporanTahunan(db, tahun, hariIni) {
  const c = await dokumen(db), th = String(tahun), r = ringkasTahun(db, th).kantong, berjalan = th >= hariIni.slice(0, 4), tanggal = berjalan ? hariIni : `${th}-12-31`;
  judul(c, 'LAPORAN KEUANGAN TAHUNAN', `Tahun ${th} — ${berjalan ? `posisi per ${tgl(tanggal)}` : `1 Januari s/d 31 Desember ${th}`}`);
  const ka = (n) => ({ content: rp(n), styles: { halign: 'right' } }), awalKas = th === db.settings.periode_mulai.slice(0, 4) ? `Saldo Bersih ${tgl(tanggalSaldoBersih(db))}` : `Saldo Awal Tahun ${th} (Pindahan dari ${th - 1})`, akhir = `Saldo Akhir Tahun ${th}`;
  const tebal = (teks, kolom, n) => [{ content: teks, colSpan: kolom, styles: { fontStyle: 'bold', textColor: NAVY, fillColor: [238, 243, 251] } }, { content: rp(n), styles: { halign: 'right', fontStyle: 'bold', textColor: NAVY, fillColor: [238, 243, 251] } }];
  // Kas Blok C dan Kas Ronda dicetak sendiri-sendiri dan tidak pernah dijumlahkan.
  [['kas', 'Kas Blok C', 'A', 'B'], ['ronda', 'Kas Ronda (terpisah)', 'C', 'D']].forEach(([dana, nama, h1, h2]) => {
    // IPL digabung per tanggal bayar supaya laporan tidak puluhan halaman; saldo berjalannya tetap sama.
    const t = r[dana], mutasi = [], perBulan = new Map(), awal = dana === 'ronda' && db.kompensasi_siap ? `Saldo Awal Tahun ${th}` : awalKas;
    for (const e of mutasiTahun(db, th, dana)) {
      if (e.batal) continue;
      const b = bulanDari(e.tanggal), x = perBulan.get(b) || { masuk: 0, keluar: 0 }; x[e.jenis] += e.jumlah; x.saldo = e.saldo; perBulan.set(b, x);
      const lama = e.sumber === 'ipl' && akhirDari(mutasi)?.ipl && akhirDari(mutasi).tanggal === e.tanggal ? akhirDari(mutasi) : null;
      if (lama) { lama.ipl++; lama.jumlah += e.jumlah; lama.saldo = e.saldo; } else mutasi.push({ ...e, ipl: e.sumber === 'ipl' ? 1 : 0 });
    }
    tabel(c, `${h1}. ${nama}: Rekap per Bulan`, ['Bulan', 'Masuk', 'Keluar', 'Saldo'], [tebal(awal, 3, t.awal), ...[...perBulan].map(([b, x]) => [namaBulan(b), rp(x.masuk), rp(x.keluar), rp(x.saldo)])], { columnStyles: kanan(1, 2, 3), foot: [[akhir, ka(t.masuk), ka(t.keluar), ka(t.akhir)]] });
    tabel(c, `${h2}. ${nama}: Mutasi`, ['Tanggal', 'Keterangan', 'Masuk', 'Keluar', 'Sisa Saldo'], [tebal(awal, 4, t.awal), ...mutasi.map((e) => [tglPendek(e.tanggal), e.ipl > 1 ? `Penerimaan IPL: ${e.ipl} pembayaran` : (e.ket || ketIpl(e)) + (e.penerima ? `. Diserahkan ke: ${e.penerima}` : ''), e.jenis === 'masuk' ? rp(e.jumlah) : '-', e.jenis === 'keluar' ? rp(e.jumlah) : '-', rp(e.saldo)])],
      { columnStyles: { 0: { cellWidth: 24 }, ...kanan(2, 3, 4) }, foot: [[{ content: akhir, colSpan: 2 }, ka(t.masuk), ka(t.keluar), ka(t.akhir)]] });
  });
  tandaTangan(c, db, 'Bendahara', tanggal); return simpan(c, `Laporan-Keuangan-${th}`);
}

const SATUAN = ['', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas'];
export function terbilang(n) {
  const f = (x) => x < 12 ? SATUAN[x] : x < 20 ? f(x - 10) + ' belas' : x < 100 ? f(Math.floor(x / 10)) + ' puluh ' + f(x % 10) : x < 200 ? 'seratus ' + f(x - 100) : x < 1000 ? f(Math.floor(x / 100)) + ' ratus ' + f(x % 100)
    : x < 2000 ? 'seribu ' + f(x - 1000) : x < 1e6 ? f(Math.floor(x / 1000)) + ' ribu ' + f(x % 1000) : x < 1e9 ? f(Math.floor(x / 1e6)) + ' juta ' + f(x % 1e6) : f(Math.floor(x / 1e9)) + ' miliar ' + f(x % 1e9);
  return n ? f(n).replace(/\s+/g, ' ').trim() : 'nol';
}
// 2. Kuitansi lunas IPL (A5 mendatar)
export async function pdfKuitansi(db, noKuitansi) {
  const isi = db.ipl.filter((i) => i.no_kuitansi === noKuitansi && !i.dibatalkan_pada).sort((a, b) => a.bulan.localeCompare(b.bulan)); if (!isi.length) throw new Error('Kuitansi tidak ditemukan.');
  const c = await dokumen(db, { format: 'a5', orientation: 'landscape' }), { doc, W, m } = c, p = isi[0], jml = (k) => isi.reduce((a, i) => a + i[k], 0), total = jml('nominal');
  doc.setFont('helvetica', 'bold').setFontSize(13).setTextColor(...NAVY).text('KUITANSI PEMBAYARAN IPL', m, c.y); doc.setFontSize(9).setTextColor(...ABU).text(`No. ${noKuitansi}`, W - m, c.y, { align: 'right' }); c.y += 7;
  const kata = terbilang(total) + ' rupiah';
  for (const [k, v] of [['Diterima dari', p.no_rumah ? `${p.nama}, ${alamat(p.no_rumah)}` : p.nama], ['Untuk bulan', `${rangkumBulan(isi.map((i) => i.bulan)).replace(/ – |–/g, ' s/d ')} (${isi.length} bulan)`], ['Tanggal / cara bayar', `${tgl(p.tanggal_bayar)} / ${p.metode}`], ['Terbilang', kata[0].toUpperCase() + kata.slice(1)]]) {
    doc.setFont('helvetica', 'normal').setFontSize(9.5).setTextColor(...ABU).text(k, m, c.y); doc.setFont('helvetica', 'bold').setTextColor(30, 41, 59); const b = doc.splitTextToSize(v, W - 2 * m - 42); doc.text(b, m + 40, c.y); c.y += 5 * b.length + .8;
  }
  c.y += 1;
  tabel(c, '', ['Iuran IPL', 'TOTAL DIBAYAR'], [[`${isi.length} bulan`, rp(total)]], { styles: { halign: 'center', fontSize: 9.5, cellPadding: 1.9, lineColor: [205, 212, 222], lineWidth: .15, textColor: [30, 41, 59] }, headStyles: { fillColor: NAVY, textColor: 255, halign: 'center' }, columnStyles: { 1: { fontStyle: 'bold', textColor: HIJAU, fontSize: 11 } } });
  const y = c.y + 9; doc.setDrawColor(...HIJAU).setLineWidth(.8).roundedRect(W / 2 - 16, y, 32, 12, 2, 2); doc.setFont('helvetica', 'bold').setFontSize(15).setTextColor(...HIJAU).text('LUNAS', W / 2, y + 8.2, { align: 'center' });
  tandaTangan(c, db, 'Bendahara', p.tanggal_bayar); return simpan(c, `Kuitansi-${(kunciRumah(p.no_rumah) || p.nama).replace(/\W/g, '-')}-${noKuitansi}`);
}
// 3. Laporan absensi ronda per malam
/** Font bawaan PDF hanya mengenal huruf Latin; emoji dan simbol lain dibuang agar tidak menjadi karakter acak. */
const latin = (t) => String(t ?? '').replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D]/g, '"').replace(/[^\n\x20-\x7E\xA0-\xFF–—•…]/gu, '').replace(/ {2,}/g, ' ').replace(/ +(?=[.,;:!?])/g, '').trim();
/** Satu halaman: bila isinya panjang, disusun ulang lebih rapat (k), lalu tanpa kolom tanda tangan. Regu yang luar biasa besar (di atas 35 orang) tetap dibuat terbaca walau lebih dari satu halaman. */
export async function pdfAbsensi(db, tanggal) {
  let c; for (const [k, ttd] of [[1, 1], [.88, 1], [.76, 1], [.76, 0], [.64, 0], [.54, 0], [.76, 1]]) { c = await susunAbsensi(db, tanggal, k, ttd); if (c.doc.getNumberOfPages() === 1) break; }
  return simpan(c, `Absensi-Ronda-Group-${grupPada(db, tanggal)}-${tanggal}`);
}
async function susunAbsensi(db, tanggal, k, ttd) {
  const c = await dokumen(db), { doc, W, H, m } = c, L = W - 2 * m, petugas = petugasMalam(db, tanggal), r = rekapMalam(db, petugas, tanggal), malam = malamRonda(db, tanggal);
  const ruang = (tinggi) => { if (c.y + tinggi > H - 14) { doc.addPage(); c.y = 16; } };
  judul(c, `LAPORAN ABSENSI RONDA ${malamHari(tanggal).toUpperCase()}`, `Group ${grupPada(db, tanggal)} — ${tglHari(tanggal)}, pukul ${jamRonda(db)}`);
  tabel(c, '', ['No', 'Nama', 'Status', 'Kompensasi', 'Keterangan'], petugas.map((p, i) => [i + 1, latin(namaRumah(p.nama, p.warga?.no_rumah)) + (p.ketua ? ' - Ketua' : ''), p.status || 'Belum diisi', p.status === 'Kompensasi' ? rp(p.nominal) : '-', latin([p.asal && `Susulan, semula ${p.asal}`, p.catatan].filter(Boolean).join('. ')) || '-']),
    { margin: { left: m, right: m, top: 16, bottom: 14 }, styles: { font: 'helvetica', fontSize: 9.5 * k, cellPadding: 2 * k, lineColor: [205, 212, 222], lineWidth: .15, textColor: [30, 41, 59], fillColor: false }, columnStyles: { 0: { halign: 'center', cellWidth: 11 }, 1: { cellWidth: 58 }, 2: { cellWidth: 26 }, ...kanan(3), 3: { halign: 'right', cellWidth: 27 } }, didParseCell: warnai(2, { Hadir: HIJAU, Alfa: MERAH, Kompensasi: [122, 88, 10] }) });
  // Kotak rekapitulasi
  c.y -= 2; const f = 9 * k, sel = [...STATUS_RONDA.map((s) => [s, r.jumlah[s]]), ['Belum diisi', r.belum]];
  doc.setFont('helvetica', 'normal').setFontSize(f); const nama = [...(r.kompensasi.length ? doc.splitTextToSize(`Warga kompensasi: ${r.kompensasi.map((p) => latin(namaRumah(p.nama, p.warga?.no_rumah))).join(', ')}.${r.diterima && !db.kompensasi_siap ? ` Sudah diterima Bendahara ${rp(r.diterima)}.` : ''}`, L - 10) : []), ...(db.kompensasi_siap ? barisBagi(r).flatMap((b) => doc.splitTextToSize(latin(b), L - 10)) : [])], tinggi = 36 * k + nama.length * 4.2 * k + (nama.length ? 2 : 0);
  ruang(tinggi); let y = c.y; doc.setFillColor(238, 243, 251).setDrawColor(...NAVY).setLineWidth(.6).roundedRect(m, y, L, tinggi, 2, 2, 'FD');
  doc.setFont('helvetica', 'bold').setFontSize(10.5 * k).setTextColor(...NAVY).text('REKAPITULASI KEHADIRAN & TOTAL KOMPENSASI', m + 5, y += 6.5 * k);
  sel.forEach(([l, n], i) => { const x = m + L / 6 * (i + .5); doc.setFont('helvetica', 'bold').setFontSize(14 * k).setTextColor(...NAVY).text(String(n), x, y + 8.5 * k, { align: 'center' }); doc.setFont('helvetica', 'normal').setFontSize(8.5 * k).setTextColor(60, 70, 85).text(l, x, y + 12.8 * k, { align: 'center' }); });
  y += 17 * k; doc.setDrawColor(...EMAS).setLineWidth(.4).line(m + 5, y, W - m - 5, y); y += 7.5 * k;
  doc.setFont('helvetica', 'bold').setFontSize(10.5 * k).setTextColor(30, 41, 59).text('Total Uang Kompensasi', m + 5, y); doc.setFontSize(13 * k).setTextColor(...NAVY).text(`${latin(r.rumus.replace('×', 'x'))} = ${rp(r.total)}`, W - m - 5, y, { align: 'right' });
  if (nama.length) doc.setFont('helvetica', 'normal').setFontSize(f).setTextColor(60, 70, 85).text(nama, m + 5, y + 6 * k, { lineHeightFactor: 1.3 });
  c.y += tinggi + 7 * k;
  const umum = latin(malam.catatan_umum);
  if (umum) { doc.setFont('helvetica', 'normal').setFontSize(9.5 * k); const b = doc.splitTextToSize(umum, L); ruang(6 + b.length * 4.6 * k); doc.setFont('helvetica', 'bold').setTextColor(...NAVY).text('Catatan Umum Ronda', m, c.y); doc.setFont('helvetica', 'normal').setTextColor(30, 41, 59).text(b, m, c.y + 5 * k, { lineHeightFactor: 1.35 }); c.y += (8 + b.length * 4.6) * k; }
  const oleh = pencatat(malam); if (oleh.length) { ruang(oleh.length * 5); doc.setFont('helvetica', 'italic').setFontSize(9 * k).setTextColor(...ABU).text(oleh.map(latin), m, c.y + 1, { lineHeightFactor: 1.4 }); c.y += oleh.length * 5 * k + 5; }
  if (ttd) { c.y += 3; tandaTangan(c, db, 'Keamanan', tanggal); }
  return c;
}
// 4. Rekap tahunan ronda + jadwal resmi yang sedang berlaku (atau yang terakhir)
export async function pdfRekapRonda(db, tahun, mulai, hariIni) {
  const c = await dokumen(db), r = rekapRonda(db, tahun), periode = jadwalPada(db, mulai) || jadwalAktif(db), daftar = malamJadwal(db, periode), mingguan = periode.hari_aktif.length === 1; let ke = 0; judul(c, 'REKAP TAHUNAN RONDA & JADWAL ROTASI', `Tahun ${tahun}`);
  tabel(c, `A. Jadwal Resmi ${tgl(periode.mulai)} s/d ${tgl(akhirDari(daftar).tanggal)}`, [mingguan ? 'Minggu' : 'Malam', 'Tanggal', 'Group', 'Petugas'], daftar.filter((j) => j.grup || liburPada(db, j.tanggal)).map((j) => !j.grup ? ['-', tglHari(j.tanggal), '-', { content: `Ditiadakan, digantikan keamanan. Alasan: ${latin(sebabLibur(liburPada(db, j.tanggal)))}`, styles: { textColor: MERAH } }] : [mingguan ? `M${++ke}` : ++ke, tglHari(j.tanggal), j.grup, anggotaPada(db, j.tanggal).map((a) => a.nama + (a.is_ketua ? ' (Ketua)' : '')).join(', ') || '-']), { columnStyles: { 0: { halign: 'center', cellWidth: 15 }, 1: { cellWidth: 46 }, 2: { halign: 'center', cellWidth: 15, fontStyle: 'bold' } } });
  const p = (x) => persen(x) == null ? '-' : persen(x) + '%', tengah = (...i) => Object.fromEntries(i.map((k) => [k, { halign: 'center' }]));
  tabel(c, 'B. Kehadiran Blok C per Bulan', ['Bulan', 'Malam Ronda', 'Jatah', 'Hadir', '% Hadir'], r.bulan.map((b, i) => [namaBulan(`${tahun}-${String(i + 1).padStart(2, '0')}`), b.malam, b.total, b.Hadir, p(b)]), { columnStyles: tengah(1, 2, 3, 4), foot: [[`Tahun ${tahun}`, r.malam, r.total, r.Hadir, p(r)].map((content, i) => ({ content, styles: { halign: i ? 'center' : 'left' } }))] });
  tabel(c, 'C. Peringkat Kehadiran per Warga', ['#', 'Nama', 'Alamat', 'Jatah', ...STATUS_RONDA, '% Hadir', 'Lencana'], r.orang.map((o) => [o.peringkat ?? '-', o.nama, o.warga?.no_rumah ? alamat(o.warga.no_rumah) : '-', o.total, ...STATUS_RONDA.map((s) => o[s]), p(o), o.lencana]), { bodyStyles: { cellPadding: { vertical: 1.3, horizontal: 1.7 } }, columnStyles: tengah(0, 3, 4, 5, 6, 7, 8, 9, 10), didParseCell: warnai(10, { Teladan: [138, 100, 18], Rajin: HIJAU }) });
  catatan(c, `${SYARAT_LENCANA.map(([l, s]) => `${l}: ${s}`).join(' ')} ${KET_JATAH} Capaian yang sama berbagi peringkat.`);
  catatan(c, `Aturan: ronda ${kapanRonda(periode.hari_aktif)} ${jamRonda(db)}. ${db.kompensasi_siap ? `${aturanKompensasi(db).join('. ')}.` : `Kompensasi tidak hadir ${rp(db.settings.kompensasi_ronda)}.`} Sakit parah tidak dikenakan kompensasi. Yang bekerja ${mingguan ? malamHari(periode.mulai) : 'pada malam rondanya'} mohon memberi info kepada ketua group.`);
  tandaTangan(c, db, 'Keamanan', hariIni); return simpan(c, `Rekap-Ronda-${tahun}`);
}
