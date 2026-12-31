import { html, ikon, rp, tgl } from '../lib/util.js?v=20261231-11';
import { kepala, formulir, konfirmasi, toast } from '../lib/ui.js?v=20261231-11';
import { store, ONLINE, hariIni, muatData, dataLengkap, adalahAdmin } from '../data/store.js?v=20261231-11';
import { app, kerjakan, bulanKini } from '../lib/app.js?v=20261231-11';
import { totalGaji, tarifIpl, tanggalSaldoBersih } from '../lib/logic.js?v=20261231-11';
import { periksaQris } from '../lib/qris.js?v=20261231-11';
import { kartuAkun, aksiAkun, ubahAkun } from './akun.js?v=20261231-11';
import { formSaldoBersih, bisaSaldoBersih } from './saldo-bersih.js?v=20261231-11';
import { kartuUji } from './uji.js?v=20261231-11';
import { kartuKapasitas, cekKapasitas, aksiKapasitas } from './kapasitas.js?v=20261231-11';
import { kartuBersihNota, cekBersihNota, ubahBersihNota, aksiBersihNota } from './bersih-nota.js?v=20261231-11';
import { kartuTema, aksiTema } from './tema-warna.js?v=20261231-11';
import { kartuSapaan, aksiSapaan, ubahSapaan, segarkanPratinjau, sapaanBelumSimpan } from './sapaan-momen.js?v=20261231-11';
import { kartuRonda, aksiRonda, ubahRonda, rondaBelumSimpan } from './pengaturan-ronda.js?v=20261231-11';
import { temaDicoba } from '../lib/tema.js?v=20261231-11';
import { backupExcel } from '../lib/excel.js?v=20261231-11';
import { backupPenuh } from '../lib/backup.js?v=20261231-11';

const blok = (judul, ket, baris, act, label = 'Ubah') => html`<section class="kartu"><div class="flex justify-between items-start gap-3"><h2>${judul}</h2>${act && html`<button class="tombol tombol-garis tombol-kecil" data-act="${act}">${label}</button>`}</div>${ket && html`<p class="text-[15px] text-slate-600 mt-1">${ket}</p>`}${baris && html`<dl class="grid gap-2 mt-3">${baris.map(([k, x]) => html`<div class="flex justify-between gap-4"><dt class="text-slate-600">${k}</dt><dd class="font-semibold text-right break-words min-w-0">${x || html`<span class="text-slate-500 font-normal">Belum diisi</span>`}</dd></div>`)}</dl>`}</section>`;
const form = (judul, fields, cek) => formulir({ judul, fields, nilai: store.db.settings, simpan: async (n) => { cek?.(n); await kerjakan('simpan_pengaturan', { p: n }, 'Pengaturan tersimpan.'); } });
const RP = (nama, label, bantuan) => ({ nama, label, tipe: 'rupiah', wajib: 1, bantuan });
export default {
  render() {
    if (!adalahAdmin()) return html`${kepala('Pengaturan', 'Pola hari dan jam ronda. Pengaturan lain hanya bisa dibuka oleh Admin.')}${kartuRonda()}`;   // RT
    const db = store.db, s = db.settings, t = tarifIpl(db, bulanKini());
    return html`${kepala('Pengaturan', 'Hanya bisa dibuka oleh Admin.')}<div class="grid gap-3 lg:grid-cols-2 items-start">
      ${blok('Rekening & QRIS', 'Tampil di halaman Info Pembayaran.', [['Bank', s.bank_nama], ['No. rekening', s.bank_rekening], ['Atas nama', s.bank_atas_nama], ['WA Bendahara', s.wa_bendahara], ['QRIS', s.qris_statis && 'Sudah diisi']], 'rekening')}
      ${blok(`Saldo Bersih ${tgl(tanggalSaldoBersih(db))}`, 'Saldo awal Januari 2027. Terkunci setelah ada buku yang ditutup.', [['Kas Blok C', s.saldo_bersih_pada && rp((s.saldo_awal_kas || 0) + (s.saldo_awal_sampah || 0) + (s.saldo_awal_rukem || 0))], ['Kas Ronda', s.saldo_bersih_pada && (db.kompensasi_siap ? 'Lihat di Keuangan' : rp(s.saldo_awal_ronda))]], bisaSaldoBersih() && 'saldo', s.saldo_bersih_pada ? 'Ubah' : 'Isi')}
      ${blok('PIN Warga', 'Satu PIN bersama untuk semua warga. Mengganti PIN mengeluarkan semua warga yang sedang masuk.', [['Status', db.pin_bawaan ? html`<span class="text-red-700">Masih bawaan, segera ganti</span>` : 'Sudah diganti']], 'pin', 'Ganti PIN')}
      <section class="kartu"><h2>Backup Data</h2><p class="text-[15px] text-slate-600 mt-1">Satu file Excel berisi warga, transaksi, IPL, ronda, dan kegiatan. Berisi data pribadi, simpan di tempat aman.</p><button class="tombol tombol-hijau mt-3" data-act="backup">${ikon('file-spreadsheet')}Backup Data ke Excel (.xlsx)</button>${adalahAdmin() && html`<p class="text-[15px] text-slate-600 mt-4">Backup Penuh menyimpan seluruh isi database untuk pemulihan bila Supabase hilang, tanpa PIN dan password.</p><button class="tombol tombol-garis mt-3" data-act="backupPenuh">${ikon('database-backup')}Backup Penuh (JSON)</button>`}</section>
      ${blok('Aturan Nominal', 'Perubahan hanya berlaku untuk transaksi baru. Riwayat lama tidak berubah.', [['IPL per bulan', html`${rp(t.total)}<a class="tautan block text-sm" href="#/ipl">Ubah di Rincian IPL</a>`], ['Patokan Sampah / Rukem', `${rp(t.sampah)} / ${rp(t.rukem)} per rumah`], ['Masa bayar', `Tanggal ${s.tgl_mulai_bayar}–${s.tgl_jatuh_tempo}`], ['Patokan Keamanan', `${s.jumlah_petugas} × ${rp(s.gaji_per_orang)} = ${rp(totalGaji(s))}`]], 'nominal')}
      ${blok('Kop Surat & Pejabat', 'Dipakai di semua PDF.', [['Kop', s.kop_nama], ['', s.kop_blok], ['Ketua RT 002', s.nama_ketua_rt], ['Bendahara', s.nama_bendahara], ['Keamanan', s.nama_ketua_ronda]], 'pejabat')}
      ${blok('Kompensasi Ronda', 'Berlaku otomatis untuk setiap absensi berstatus Kompensasi. Pengisi absensi tidak bisa mengubahnya.', [['Tarif per orang', rp(s.kompensasi_ronda)]], 'kompensasi', 'Ubah tarif')}
      ${kartuRonda()}
      ${kartuTema()}
      ${kartuSapaan()}
      ${kartuAkun(db)}
      ${kartuKapasitas()}
      ${kartuBersihNota()}
      ${kartuUji()}
      ${!ONLINE && html`<section class="kartu lg:col-span-2"><h2>Mode Preview</h2><p class="text-[15px] text-slate-600 mt-1">Data hanya tersimpan di browser ini. Isi <b>js/config.js</b> untuk menghubungkan Supabase.</p><button class="tombol tombol-garis mt-3" data-act="reset">${ikon('rotate-ccw')}Kembalikan data contoh</button></section>`}</div>`;
  },
  setelah(akar) { segarkanPratinjau(); cekBersihNota(); return cekKapasitas(akar); },
  belumSimpan: () => !!temaDicoba() || sapaanBelumSimpan() || rondaBelumSimpan(),
  ubah: { ...ubahSapaan, ...ubahRonda, ...ubahBersihNota, ...ubahAkun },
  aksi: {
    rekening: () => form('Rekening & QRIS', [{ nama: 'bank_nama', label: 'Nama bank', contoh: 'mis. BCA' }, { nama: 'bank_rekening', label: 'Nomor rekening' }, { nama: 'bank_atas_nama', label: 'Atas nama rekening' }, { nama: 'wa_bendahara', label: 'Nomor WhatsApp Bendahara', tipe: 'tel', contoh: '0812...' }, { nama: 'qris_statis', label: 'String QRIS statis (opsional)', tipe: 'textarea', lebar: 1, bantuan: 'Teks hasil scan QRIS, diawali 000201. Scan QRIS Anda dengan aplikasi pembaca QR biasa, lalu salin teksnya.' }], (n) => { if (n.qris_statis) periksaQris(n.qris_statis); if (n.bank_rekening && !(n.bank_nama && n.bank_atas_nama)) throw new Error('Lengkapi nama bank dan atas nama rekening.'); }),
    saldo: () => formSaldoBersih(),
    nominal: () => form('Aturan nominal', [RP('gaji_per_orang', 'Patokan Keamanan per petugas'), { nama: 'jumlah_petugas', label: 'Jumlah petugas', tipe: 'angka', min: 1, maks: 20, wajib: 1 }, { nama: 'tgl_mulai_bayar', label: 'Tanggal mulai bayar', tipe: 'angka', min: 1, maks: 28, wajib: 1 }, { nama: 'tgl_jatuh_tempo', label: 'Tanggal jatuh tempo', tipe: 'angka', min: 1, maks: 28, wajib: 1 }]),
    kompensasi: () => form('Tarif kompensasi ronda', [{ ...RP('kompensasi_ronda', 'Kompensasi per orang', `Berlaku untuk absensi baru. Laporan malam yang sudah tersimpan tidak berubah. ${store.db.kompensasi_siap ? 'Nominal di NOTE poster ikut berubah.' : 'Teks di NOTE poster diubah terpisah lewat Generator Ronda.'}`), lebar: 1 }]),
    pejabat: () => form('Kop surat & pejabat', [{ nama: 'kop_nama', label: 'Kop baris 1', wajib: 1, lebar: 1 }, { nama: 'kop_blok', label: 'Kop baris 2', wajib: 1, lebar: 1 }, { nama: 'kop_alamat', label: 'Alamat kop', wajib: 1, lebar: 1, tipe: 'textarea' }, { nama: 'nama_ketua_rt', label: 'Nama Ketua RT 002' }, { nama: 'nama_bendahara', label: 'Nama Bendahara' }, { nama: 'nama_ketua_ronda', label: 'Nama Keamanan', bantuan: 'Nama Ketua RT dan Keamanan juga menjadi penanda tangan bawaan di Poster Jadwal Ronda.' }]),
    pin: () => formulir({ judul: 'Ganti PIN Warga', tombol: 'Ganti PIN', fields: [{ nama: 'pin', label: 'PIN baru (6 angka)', tipe: 'pin', wajib: 1 }, { nama: 'ulang', label: 'Ulangi PIN baru', tipe: 'pin', wajib: 1 }], simpan: async (n) => { if (n.pin !== n.ulang) throw new Error('Kedua PIN tidak sama.'); await kerjakan('ganti_pin', { p_pin: n.pin }, 'PIN Warga diganti. Bagikan PIN baru ke warga.'); } }),
    backup: async () => backupExcel(await dataLengkap(), hariIni()), backupPenuh: () => backupPenuh(), ...aksiAkun, ...aksiKapasitas, ...aksiBersihNota, ...aksiTema, ...aksiSapaan, ...aksiRonda,
    async reset() { if (await konfirmasi('Kembalikan data contoh?', 'Semua perubahan di mode preview browser ini akan hilang.', { ya: 'Kembalikan', bahaya: true })) { await store.backend.reset(); await muatData(); app.gambar(); toast('Data contoh dikembalikan.'); } },
  },
};
