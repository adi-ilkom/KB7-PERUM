import { alamatNama, html, ikon, rp, tgl, tglPendek, tglHariPendek, capWaktu, namaBulan, rangkumBulan, waktuWIB, bulanDari, tambahBulan } from '../lib/util.js?v=20261230-12';
import { kepala, subTab, kosong, pilih, formulir, konfirmasi, dialog } from '../lib/ui.js?v=20261230-12';
import { store, hariIni, muatTahun, bolehKeuangan, bolehKasRonda, kompensasiSiap, bolehTutupBuku, adalahAdmin } from '../data/store.js?v=20261230-12';
import { app, kerjakan, tanggalInput, tanggalRonda, awalRonda, bulanKini, tahunAda, daftarBulan, daftarTahun, perluTahun } from '../lib/app.js?v=20261230-12';
import { KANTONG, TAGIHAN, JENIS_TAGIHAN, mutasiTahun, mutasiBulan, rekapBulan, tagihanBulan, patokanTagihan, awalCatat, tanggalSaldoBersih, saldo, terkunci, bulanTutup } from '../lib/logic.js?v=20261230-12';
import { pdfLaporanBulanan, pdfLaporanTahunan } from '../lib/pdf.js?v=20261230-12';
import { excelRekapan } from '../lib/excel.js?v=20261230-12';
import { kolomNota, penyimpanNota, lihatNota } from '../lib/nota.js?v=20261230-12';
import { kartuSaldo, kartuRonda, kartuTagihan } from './kartu-kas.js?v=20261230-12';
import { wajibSiap, formSaldoBersih, bisaSaldoBersih } from './saldo-bersih.js?v=20261230-12';
import { aksiSusulan, bolehSusulan, bisaBatalSusulan } from './susulan.js?v=20261230-12';
import { bukaKuitansi } from './ipl.js?v=20261230-12';

// bulan: saringan mutasi ('' = setahun). pilihan: bulan untuk Tagihan dan Rekapan, selalu satu bulan.
// Tahun Kas Ronda dipilih terpisah karena sudah berjalan sejak Desember 2026.
const v = { tahun: null, tahunRonda: null, bulan: '', pilihan: '' };
const SALAH_INPUT = 'Dibatalkan karena salah input';
const tahun = () => v.tahun = tahunAda('kas', v.tahun);
const tahunRonda = () => v.tahunRonda = tahunAda('kasRonda', v.tahunRonda || tanggalRonda().slice(0, 4));
const boleh = (dana) => dana === 'ronda' ? bolehKasRonda() : bolehKeuangan();
const bulan = () => { const d = daftarBulan(tahun()); return d.includes(v.pilihan) ? v.pilihan : d[0]; };
const namaKunci = (b) => namaBulan(b) + (terkunci(store.db, b) ? ' (tutup)' : '');
const pilihTahun = () => pilih('pilih-tahun', 'tahun', tahun(), daftarTahun('kas').map((t) => [t, t]), 'Pilih tahun');
const pilihSatuBulan = () => html`<div class="saring-kas">${pilihTahun()}${pilih('pilih-satu', 'pilihan', bulan(), daftarBulan(tahun()).map((b) => [b, namaKunci(b)]), 'Pilih bulan')}</div>`;
const judulBulan = (b) => b === bulanKini() ? 'Bulan Ini' : namaBulan(b);

/** Cap waktu dari server; tidak ada isian untuk mengubahnya. */
const dicatat = (x, oleh) => x && html`<p class="cap-waktu">Dicatat: ${capWaktu(x)}${oleh && ` oleh ${oleh}`}</p>`;
const jejakBatal = (b) => b && html`<p class="jejak-batal">${SALAH_INPUT}<small>${capWaktu(b.pada)}${b.oleh && ` oleh ${b.oleh}`}</small></p>`;
/** Tombol lihat foto, atau keterangan bila Master Admin sudah membersihkan foto tahun itu. */
const tombolNota = (path, bersih) => !path ? bersih && html`<p class="nota-bersih">Foto nota tahun sebelumnya sudah dibersihkan untuk menghemat penyimpanan server.</p>` : html`<button type="button" class="tautan-nota" data-act="nota" data-path="${path}">${ikon('image', 'w-4 h-4')}Lihat foto nota</button>`;

function barisMutasi(e) {
  const db = store.db, masuk = e.jenis === 'masuk', susulan = !!e.susulan, bisa = susulan ? bisaBatalSusulan(db.transaksi.find((t) => t.id === e.id)) : boleh(e.dana) && !e.batal && ['manual', 'tagihan'].includes(e.sumber) && !terkunci(db, bulanDari(e.tanggal));
  return html`<div class="mutasi-baris ${e.batal && 'batal'}"><div class="flex-1 min-w-0"><p class="mutasi-tgl">${tglHariPendek(e.tanggal)}</p><p class="mutasi-ket">${e.ket}${susulan && html` <span class="cap cap-emas">Susulan</span>`}</p>${e.sumber === 'kompensasi' && kompensasiSiap() && html`<p class="mutasi-penerima">${/* malam di tahun yang belum dimuat tidak diberi keterangan aturan */ e.bagi == null ? 'Ronda' : e.bagi ? 'Bagian 50% Kas Ronda, ronda' : 'Aturan lama, 100% Kas Ronda, ronda'} ${tglPendek(e.malam)}</p>`}${e.penerima && html`<p class="mutasi-penerima">Diserahkan ke: <b>${e.penerima}</b></p>`}${dicatat(e.dicatat, e.oleh)}${jejakBatal(e.batal)}
      ${(e.nota || e.notaBersih || bisa) && html`<div class="mutasi-aksi">${tombolNota(e.nota, e.notaBersih)}${bisa && html`<button type="button" class="tautan-batal" data-act="${susulan ? 'batalSusulan' : 'batalkan'}" data-id="${e.id}">Batalkan (Salah Input)</button>`}</div>`}</div>
    <div class="mutasi-uang"><b class="angka ${masuk ? 'text-hijau' : 'text-red-700'}">${masuk ? '+' : '−'}${rp(e.jumlah)}</b>${!e.batal && html`<small>Sisa saldo<span class="angka">${rp(e.saldo)}</span></small>`}</div></div>`;
}
/** Mutasi gaya m-Banking, terbaru di atas. IPL sebulan digabung menjadi satu baris supaya belanja tidak tenggelam. */
function mutasi(dana) {
  const db = store.db, kas = dana === 'kas', th = kas ? tahun() : tahunRonda(), tunggu = perluTahun(th), awal = kas || !kompensasiSiap() ? db.settings.periode_mulai : '';
  const ada = tunggu ? new Set() : new Set(mutasiTahun(db, th, dana).map((e) => bulanDari(e.tanggal))), semua = [...new Set([...daftarBulan(th, dana), ...ada])].sort().reverse();
  if (v.bulan && !semua.includes(v.bulan)) v.bulan = '';
  const saring = html`<div class="saring-kas">${kas ? pilihTahun() : pilih('pilih-tahun', 'tahunRonda', th, daftarTahun('kasRonda').map((t) => [t, t]), 'Pilih tahun')}${pilih('pilih-bulan', 'bulan', v.bulan, [['', 'Semua bulan'], ...semua.map((b) => [b, namaKunci(b)])], 'Pilih bulan')}</div>`;
  if (tunggu) return html`${saring}${tunggu}`;
  const daftar = v.bulan ? [v.bulan] : semua.filter((b) => ada.has(b) || b === (kas ? bulanKini() : bulanDari(tanggalRonda())) || b === awal);
  return html`${saring}${daftar.length ? daftar.map((b) => { const m = mutasiBulan(db, b, dana), pertama = b === awal;
    return html`<section class="kartu kartu-rapat mb-3" aria-label="${namaBulan(b)}"><div class="mutasi-bulan"><h2>${namaBulan(b)}</h2><p>Masuk <b class="text-hijau angka">${rp(m.masuk)}</b> <span>Keluar <b class="text-red-700 angka">${rp(m.keluar)}</b></span></p></div><div class="daftar mutasi">
      <div class="baris-saldo"><div class="flex-1 min-w-0"><p>Saldo akhir</p></div><b class="angka whitespace-nowrap">${rp(m.akhir)}</b></div>
      ${kas && m.ipl.daftar.length > 0 && html`<button type="button" class="mutasi-baris mutasi-ipl" data-act="rincianIpl" data-bulan="${b}"><div class="flex-1 min-w-0"><p class="mutasi-ket">Total IPL Masuk ${judulBulan(b)} (${m.ipl.rumah} rumah)</p><span class="ketuk">Ketuk untuk lihat nama warga${ikon('chevron-right', 'w-5 h-5')}</span></div><div class="mutasi-uang"><b class="angka text-hijau">+${rp(m.ipl.jumlah)}</b></div></button>`}
      ${m.baris.length ? [...m.baris].reverse().map(barisMutasi) : !(kas && m.ipl.daftar.length) && html`<p class="text-slate-600">Belum ada uang masuk atau keluar.</p>`}
      <div class="baris-saldo"><div class="flex-1 min-w-0"><p>${pertama ? `Saldo bersih ${tgl(tanggalSaldoBersih(db))}` : 'Saldo awal bulan'}</p></div><b class="angka whitespace-nowrap">${rp(m.awal)}</b></div></div></section>`; }) : kosong('receipt-text', 'Belum ada catatan')}`;
}
function dialogIpl(b) {
  const m = mutasiBulan(store.db, b, 'kas').ipl;
  dialog({ judul: `IPL Masuk ${namaBulan(b)}`, isi: html`<p class="catatan mb-3"><b class="text-xl text-navy angka">${rp(m.jumlah)}</b> dari ${m.rumah} rumah${m.batal > 0 && `, ${m.batal} dibatalkan`}</p><div class="daftar rincian-ipl-masuk">${[...m.daftar].reverse().map((e) => html`<div class="mutasi-baris ${e.batal && 'batal'}"><div class="flex-1 min-w-0"><p class="mutasi-ket">${alamatNama(e.no_rumah, e.nama)}</p><p class="mutasi-penerima">IPL ${rangkumBulan(e.bulan).replace(/ – |–/g, ' s/d ')}</p><p class="mutasi-tgl">${tglHariPendek(e.tanggal)}</p>${dicatat(e.dicatat, e.oleh)}${jejakBatal(e.batal)}</div><div class="mutasi-uang"><b class="angka text-hijau">+${rp(e.jumlah)}</b>${!e.batal && html`<button type="button" class="tautan-nota" data-act="kuitansi" data-no="${e.id}">Kuitansi</button>`}</div></div>`)}</div>`,
    aksi: { kuitansi: (x, d) => { d.close(); return bukaKuitansi(x.dataset.no); } } });
}

// ---------- Tagihan rutin ----------
const tagihan = () => { const tunggu = perluTahun(tahun()); return html`${pilihSatuBulan()}${tunggu || html`<h2 class="judul-zona">Status Tagihan ${namaBulan(bulan())}</h2><div class="tiga-status">${tagihanBulan(store.db, bulan()).map(kartuTagihan)}</div>`}`; };
const transaksiDari = (k) => store.db.transaksi.find((t) => t.kewajiban_id === k.id);
const notaTagihan = (k) => { const t = transaksiDari(k); return tombolNota(t?.nota_path, t?.nota_dibersihkan_pada); };
function isiBayar(k) {
  const t = transaksiDari(k);
  if (k.sebelum_pembukuan) return html`<p class="mt-2">Sudah diselesaikan sebelum pembukuan portal dimulai. Uangnya tidak memotong Saldo Kas Blok C.</p>${dicatat(k.dibuat_pada, k.dicatat_oleh)}`;
  return html`<p class="nilai-besar angka">${rp(k.total)}</p><p>Dibayar ${tglHariPendek(k.tanggal)}</p>${t?.penerima && html`<p>Diserahkan ke: <b>${t.penerima}</b></p>`}${k.catatan && html`<p>Catatan: ${k.catatan}</p>`}${dicatat(k.dibuat_pada, k.dicatat_oleh)}<div class="mutasi-aksi">${tombolNota(t?.nota_path, t?.nota_dibersihkan_pada)}</div>`;
}
function rincianTagihan(jenis) {
  const db = store.db, tunggu = perluTahun(tahun()), kembali = html`<a href="#/keuangan/tagihan" class="tautan inline-block mb-3">Semua tagihan</a>`; if (tunggu) return html`${kembali}${pilihSatuBulan()}${tunggu}`;
  const b = bulan(), t = tagihanBulan(db, b).find((x) => x.jenis === jenis), p = patokanTagihan(db, jenis, b, hariIni()), k = t.bayar;
  const riwayat = db.kewajiban.filter((x) => x.jenis === jenis && x.bulan.startsWith(tahun()) && x !== k).sort((x, y) => x.bulan < y.bulan ? 1 : -1);
  return html`${kembali}${pilihSatuBulan()}<section class="kartu kartu-status ${k ? 'lunas' : 'belum'}"><span class="kartu-kas-judul"><span class="dana-ikon">${ikon(t.ikon)}</span><h2>${t.nama} ${namaBulan(b)}</h2></span><b class="status-besar">${k ? 'Lunas ✓' : 'Belum Dibayar'}</b>
      ${k ? isiBayar(k) : html`<ul class="patokan"><li>${jenis === 'gaji' ? `Tetap ${rp(p.nominal)} untuk ${db.settings.jumlah_petugas} petugas.` : `Patokan ${rp(p.tarif)} per rumah.`}</li><li>${p.warga} rumah warga tinggal yang terdata.</li><li>${p.lunas} rumah sudah bayar IPL ${namaBulan(b)}.</li></ul><p class="bantuan">Saldo Kas Blok C baru berkurang setelah Bendahara mencatat pembayaran.</p>`}
      ${bolehKeuangan() && html`<div class="mt-4">${k ? !terkunci(db, bulanDari(k.tanggal)) && html`<button type="button" class="tombol tombol-garis !text-red-700" data-act="batalTagihan" data-id="${k.id}">Batalkan (Salah Input)</button>` : html`<button type="button" class="tombol tombol-hijau" data-act="bayarTagihan" data-jenis="${jenis}">${ikon('check')}Catat Pembayaran</button>`}</div>`}</section>
    <details class="kartu mt-3 riwayat-tagihan"><summary>Lihat pembayaran bulan lain di ${tahun()}</summary>${riwayat.length ? html`<div class="daftar mt-2">${riwayat.map((x) => html`<div class="mutasi-baris ${x.dibatalkan_pada && 'batal'}"><div class="flex-1 min-w-0"><p class="mutasi-ket">${namaBulan(x.bulan)}</p>${x.sebelum_pembukuan ? html`<p>Selesai sebelum pembukuan portal</p>` : html`<p>Dibayar ${tglHariPendek(x.tanggal)}</p>`}${x.catatan && html`<p>${x.catatan}</p>`}${dicatat(x.dibuat_pada, x.dicatat_oleh)}${x.dibatalkan_pada && jejakBatal({ pada: x.dibatalkan_pada, oleh: x.dibatalkan_oleh })}${notaTagihan(x)}</div><div class="mutasi-uang">${x.sebelum_pembukuan ? '' : html`<b class="angka">${rp(x.total)}</b>`}${!x.dibatalkan_pada && html`<small>Lunas ✓</small>`}</div></div>`)}</div>` : html`<p class="text-slate-600 mt-2">Belum ada pembayaran lain di tahun ini.</p>`}</details>`;
}

// ---------- Rekapan bulanan dan tutup buku ----------
const uang = (l, n, c = '') => html`<div class="rekap-baris ${c}"><span>${l}</span><b class="angka">${rp(n)}</b></div>`;
const rinci = (e) => uang(html`${e.ket}<small>${tglHariPendek(e.tanggal)}${e.penerima && `, diserahkan ke ${e.penerima}`}</small>`, e.jumlah, 'anak');
function rekapan() {
  const db = store.db, tunggu = perluTahun(tahun()); if (tunggu) return html`${pilihSatuBulan()}${tunggu}`;
  const b = bulan(), r = rekapBulan(db, b), tutup = db.tutup_buku.find((x) => x.bulan === b), sudah = bulanTutup(db), ujung = sudah[sudah.length - 1]; let giliran = db.settings.periode_mulai; while (sudah.includes(giliran)) giliran = tambahBulan(giliran, 1);
  const awal = b === db.settings.periode_mulai ? `Saldo Bersih ${tgl(tanggalSaldoBersih(db))}` : 'Saldo Awal Bulan';
  return html`${pilihSatuBulan()}<div class="grid gap-3 lg:grid-cols-2 items-start"><section class="kartu rekap"><h2>Kas Blok C, ${namaBulan(b)}</h2>${uang(awal, r.awal, 'pokok')}
      <h3>Pemasukan</h3>${uang(`IPL masuk (${r.ipl.rumah} rumah)`, r.ipl.jumlah)}${r.lain.map(rinci)}${uang('Total Pemasukan', r.masuk, 'jumlah')}
      <h3>Pengeluaran</h3>${r.tagihan.map((t) => html`${uang(html`${t.nama}${!t.daftar.length && html`<small>${t.bayar ? t.bayar.sebelum_pembukuan ? 'Selesai sebelum pembukuan portal' : `Dibayar ${tglHariPendek(t.bayar.tanggal)}` : 'Belum Dibayar'}</small>`}`, t.jumlah)}${t.daftar.map(rinci)}`)}
      ${uang('Operasional', r.operasional.reduce((a, e) => a + e.jumlah, 0))}${r.operasional.map(rinci)}${uang('Total Pengeluaran', r.keluar, 'jumlah')}${uang('Saldo Akhir Bulan', r.akhir, 'pokok')}</section>
    <div class="grid gap-3"><section class="kartu rekap rekap-ronda-kas"><h2>Kas Ronda, ${namaBulan(b)}</h2><p class="bantuan">Terpisah dan tidak dijumlahkan ke Kas Blok C.</p>${uang(kompensasiSiap() ? 'Saldo Awal Bulan' : awal, r.ronda.awal, 'pokok')}${r.ronda.daftarMasuk.map(rinci)}${uang('Total Masuk', r.ronda.masuk, 'jumlah')}${r.ronda.daftarKeluar.map(rinci)}${uang('Total Keluar', r.ronda.keluar, 'jumlah')}${uang('Saldo Akhir Bulan', r.ronda.akhir, 'pokok')}</section>
    <section class="kartu"><h2>Tutup Buku</h2><p class="text-[15px] text-slate-600 mt-1">${tutup ? `Ditutup oleh ${tutup.ditutup_oleh}, ${waktuWIB(tutup.ditutup_pada)}.` : b === giliran ? 'Masih terbuka. Menutup buku mengunci semua catatan bulan ini.' : `Masih terbuka. Tutup dulu buku ${namaBulan(giliran)}.`}</p>
      ${tutup ? adalahAdmin() && b === ujung && html`<button type="button" class="tombol tombol-garis mt-3" data-act="bukaBuku" data-bulan="${b}">${ikon('lock-open')}Buka kembali</button>` : bolehTutupBuku() && b === giliran && html`<button type="button" class="tombol tombol-garis mt-3" data-act="tutupBuku" data-bulan="${b}">${ikon('lock')}Tutup Buku ${namaBulan(b)}</button>`}</section></div></div>`;
}

// ---------- Formulir ----------
const kolomTanggal = (label, ronda) => ({ nama: 'tanggal', label, tipe: 'date', wajib: 1, min: ronda ? awalRonda() : awalCatat(store.db), maks: ronda ? tanggalRonda() : tanggalInput(), bantuan: 'Terisi hari ini. Ubah sesuai nota bila telat mencatat.' });
async function cekCukup(dana, jumlah) {
  const sisa = saldo(store.db, dana);
  if (jumlah > sisa && !await konfirmasi('Saldo tidak cukup', `${KANTONG[dana].nama} hanya ${rp(sisa)}. Setelah dicatat, saldonya menjadi minus.`, { ya: 'Tetap catat', bahaya: true })) throw new Error('Belum disimpan. Periksa kembali nominalnya.');
}
function formTransaksi(jenis, dana) {
  wajibSiap(); const keluar = jenis === 'keluar', simpanNota = penyimpanNota(), ronda = dana === 'ronda';
  const d = formulir({ judul: `Catat ${keluar ? 'Pengeluaran' : 'Pemasukan'} ${KANTONG[dana].nama}`, nilai: { tanggal: ronda ? tanggalRonda() : tanggalInput() },
    pengantar: !keluar && html`<p class="catatan mb-4">${ronda ? 'Untuk uang masuk selain kompensasi dari absensi. Kompensasi dikonfirmasi lewat halaman Ronda, dan yang menyusul dicatat lewat Kompensasi Susulan.' : 'Untuk uang masuk selain IPL. Pembayaran IPL dicatat di menu IPL.'}</p>`,
    fields: [{ nama: 'jumlah', label: 'Nominal', tipe: 'rupiah', wajib: 1 }, kolomTanggal('Tanggal transaksi', ronda), { nama: 'keterangan', label: 'Keterangan', wajib: 1, lebar: 1, contoh: keluar ? ronda ? 'mis. Kopi dan gula pos ronda' : 'mis. Beli 3 lampu jalan' : 'mis. Donasi warga' }, ...(keluar ? [{ nama: 'penerima', label: 'Diserahkan ke / Penerima', wajib: 1, lebar: 1, contoh: 'mis. Mas Juki' }, kolomNota] : [])],
    simpan: async (n, kode) => {
      if (keluar) await cekCukup(dana, n.jumlah);
      const kirim = (nota_path) => kerjakan('simpan_transaksi', { p: { ...n, nota_path, jenis, kantong: dana, kategori: keluar ? 'Operasional' : 'Pemasukan lain', client_request_id: kode } }, `${keluar ? 'Pengeluaran' : 'Pemasukan'} tersimpan.`);
      await (keluar ? simpanNota(d, kirim) : kirim());
    } });
}
function formTagihan(jenis) {
  wajibSiap(); const db = store.db, b = bulan(), p = patokanTagihan(db, jenis, b, hariIni()), { nama } = TAGIHAN[jenis], gaji = jenis === 'gaji', simpanNota = penyimpanNota();
  const d = formulir({ judul: `Bayar ${nama} ${namaBulan(b)}`, tombol: 'Simpan Pembayaran', nilai: { tanggal: tanggalInput(), jumlah: gaji ? p.nominal : '', penerima: gaji ? `${db.settings.jumlah_petugas} petugas keamanan` : '' },
    pengantar: html`<div class="catatan mb-4"><b>Contekan</b><br>${gaji ? `Tetap ${rp(p.nominal)} untuk ${db.settings.jumlah_petugas} petugas.` : html`${p.warga} rumah terdata × ${rp(p.tarif)} = <b>${rp(p.nominal)}</b><br>${p.lunas} rumah sudah bayar IPL × ${rp(p.tarif)} = <b>${rp(p.nominalLunas)}</b>`}<br>Isi sesuai uang yang benar-benar dibayarkan.</div>`,
    fields: [{ nama: 'jumlah', label: 'Nominal dibayar', tipe: 'rupiah', wajib: 1 }, kolomTanggal('Tanggal bayar'), { nama: 'penerima', label: 'Diserahkan ke / Penerima', lebar: 1, contoh: 'mis. Pak Sampah' }, { nama: 'catatan', label: 'Catatan (opsional)', lebar: 1, contoh: 'mis. untuk 62 rumah' }, kolomNota],
    simpan: async (n, kode) => { await cekCukup('kas', n.jumlah); await simpanNota(d, (nota_path) => kerjakan('bayar_kewajiban', { p: { ...n, nota_path, jenis, bulan: b, client_request_id: kode } }, `${nama} ${namaBulan(b)} Lunas ✓`)); } });
}
const batalkan = async (judul, nama, args) => { wajibSiap(); if (await konfirmasi('Batalkan (Salah Input)?', `${judul} Saldo langsung dikembalikan. Catatannya tetap terlihat, dicoret dengan tulisan "${SALAH_INPUT}".`, { ya: 'Ya, batalkan', bahaya: true })) await kerjakan(nama, args, 'Dibatalkan. Saldo sudah dikembalikan.'); };

const SLUG = Object.fromEntries(JENIS_TAGIHAN.map((k) => [TAGIHAN[k].slug, k])), LAMA = { arus: 'kas', kewajiban: 'tagihan', tutup: 'rekapan' };
export default {
  render(sub = 'kas') {
    sub = LAMA[sub] || sub; const jenis = SLUG[sub]; if (!jenis && !['kas', 'tagihan', 'ronda', 'rekapan'].includes(sub)) sub = 'kas';
    const catat = (dana) => boleh(dana) && html`<button class="tombol tombol-hijau" data-act="masuk" data-dana="${dana}">${ikon('plus')}Pemasukan</button><button class="tombol tombol-utama" data-act="pengeluaran" data-dana="${dana}">${ikon('minus')}Pengeluaran</button>`;
    const aksi = sub === 'kas' ? catat('kas') : sub === 'ronda' ? catat('ronda') : sub === 'rekapan' ? html`<button class="tombol tombol-garis" data-act="laporan" data-bulan="${bulan()}">${ikon('file-down')}PDF</button><button class="tombol tombol-garis" data-act="excel">${ikon('file-spreadsheet')}Excel</button><button class="tombol tombol-garis" data-act="laporan">${ikon('file-down')}PDF Tahun ${tahun()}</button>` : '';
    return html`${kepala('Keuangan', { kas: 'Uang masuk dan keluar Kas Blok C.', ronda: 'Uang kompensasi ronda, terpisah dari Kas Blok C.', rekapan: 'Ringkasan akhir bulan.' }[sub] || 'Tagihan rutin Blok C setiap bulan.', aksi)}
      ${subTab('keuangan', jenis ? 'tagihan' : sub, [['kas', 'Blok C'], ['tagihan', 'Tagihan'], ['ronda', 'Kas Ronda'], ['rekapan', 'Rekapan']])}${jenis ? rincianTagihan(jenis) : sub === 'kas' ? html`<div class="saldo-diam mb-3">${kartuSaldo()}</div>${bisaSaldoBersih() && html`<button type="button" class="tautan-nota mb-2" data-act="saldoBersih">Isi atau ubah Saldo Bersih 10 Januari</button>`}${mutasi('kas')}` : sub === 'ronda' ? html`<div class="saldo-diam mb-3">${kartuRonda()}</div>${bolehSusulan() && html`<button class="tombol tombol-garis mb-3" data-act="daftarSusulan">${ikon('hand-coins')}Catat Kompensasi Susulan</button>`}${mutasi('ronda')}` : sub === 'tagihan' ? tagihan() : rekapan()}`;
  },
  ubah: { tahunRonda(x) { Object.assign(v, { tahunRonda: x, bulan: '' }); app.gambar(); }, tahun(x) { Object.assign(v, { tahun: x, bulan: '', pilihan: '' }); app.gambar(); }, bulan(x) { v.bulan = x; app.gambar(); }, pilihan(x) { v.pilihan = x; app.gambar(); } },
  aksi: { ...aksiSusulan,
    saldoBersih: () => formSaldoBersih(), masuk: (b) => formTransaksi('masuk', b.dataset.dana), pengeluaran: (b) => formTransaksi('keluar', b.dataset.dana),
    rincianIpl: (b) => dialogIpl(b.dataset.bulan), nota: (b) => lihatNota(b.dataset.path), bayarTagihan: (b) => formTagihan(b.dataset.jenis),
    batalkan(b) { const t = store.db.transaksi.find((x) => x.id === b.dataset.id), isi = `"${t.keterangan}" sebesar ${rp(t.jumlah)}.`; return t.kewajiban_id ? batalkan(isi, 'batal_kewajiban', { p_id: t.kewajiban_id }) : batalkan(isi, 'batal_transaksi', { p_id: t.id }); },
    batalTagihan(b) { const k = store.db.kewajiban.find((x) => x.id === b.dataset.id); return batalkan(`${TAGIHAN[k.jenis].nama} ${namaBulan(k.bulan)}${k.total ? ` sebesar ${rp(k.total)}` : ''}.`, 'batal_kewajiban', { p_id: k.id }); },
    /** Tanpa bulan, laporannya setahun penuh. */
    async laporan(b) { const bl = b.dataset.bulan, th = tahun(); await muatTahun(th); return bl ? pdfLaporanBulanan(store.db, bl, hariIni()) : pdfLaporanTahunan(store.db, th, hariIni()); },
    async excel() { await muatTahun(tahun()); return excelRekapan(store.db, bulan()); },
    async tutupBuku(b) {
      const bl = b.dataset.bulan, belum = tagihanBulan(store.db, bl).filter((k) => !k.bayar).map((k) => k.nama), berjalan = bl === bulanDari(hariIni());
      if (await konfirmasi(`Tutup buku ${namaBulan(bl)}?`, `${berjalan ? 'Bulan ini masih berjalan, jadi catatan berikutnya tidak bisa disimpan sampai bulan depan. ' : ''}${belum.length ? `Belum dibayar: ${belum.join(', ')}. ` : ''}Setelah ditutup, catatan bulan ini tidak bisa dibatalkan.`, { ya: 'Tutup Buku' })) await kerjakan('tutup_buku', { p_bulan: bl }, `Buku ${namaBulan(bl)} ditutup.`);
    },
    bukaBuku: (b) => formulir({ judul: `Buka kembali ${namaBulan(b.dataset.bulan)}`, tombol: 'Buka buku', bahaya: true, fields: [{ nama: 'alasan', label: 'Alasan membuka buku', wajib: 1, lebar: 1, tipe: 'textarea', bantuan: 'Alasan ini tercatat permanen dan bisa dilihat warga.' }], simpan: (n) => kerjakan('buka_buku', { p_bulan: b.dataset.bulan, p_alasan: n.alasan }, 'Buku dibuka kembali.') }),
  },
};
