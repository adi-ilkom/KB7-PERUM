// Kartu Kapasitas Server di Pengaturan. Hanya Master Admin; server memeriksa ulang di get_kapasitas_database_admin.
import { html, ikon, waktuWIB } from '../lib/util.js?v=20261231-11';
import { store, rpc, muatData, adalahAdmin } from '../data/store.js?v=20261231-11';
import { app } from '../lib/app.js?v=20261231-11';

const NAMA = { warga: 'Data Warga', ipl_pembayaran: 'Pembayaran IPL', rincian_ipl: 'Rincian Tarif IPL', transaksi: 'Transaksi Keuangan', kewajiban: 'Tagihan Rutin', tutup_buku: 'Tutup Buku', ronda_anggota: 'Anggota Ronda', ronda_jadwal: 'Jadwal Ronda', ronda_poster: 'Poster Jadwal Ronda', ronda_pengaturan: 'Pengaturan Ronda',
  ronda_absensi: 'Absensi Ronda', ronda_malam: 'Catatan Malam Ronda', ronda_setoran: 'Kompensasi Ronda', kegiatan: 'Kegiatan & Pengumuman', video: 'Dokumentasi Video', struktur_pengurus: 'Struktur Pengurus', dokumen_pbb: 'Dokumen PBB', catatan_pengurus: 'Catatan Pengurus', profiles: 'Akun Pengurus', audit_logs: 'Riwayat Perubahan', settings: 'Pengaturan' };
const kosong = () => ({ sumber: store.backend, data: null, galat: '', takAda: false, memuat: false });
let v = { sumber: null }, buka = false;

const angka = (n, d) => n.toLocaleString('id-ID', { maximumFractionDigits: d });
/** Satuan 1.024, sama dengan batas 500 MB dan 1 GB dari Supabase. */
const ukuran = (b) => b < 1024 ? `${b} byte` : b < 1048576 ? `${angka(b / 1024, 0)} KB` : `${angka(b / 1048576, 1)} MB`;
const status = (p) => p > 85 ? ['penuh', 'Hampir penuh'] : p >= 70 ? ['waspada', 'Perlu dipantau'] : ['', 'Aman'];
const siap = () => !store.backend.online || (store.db.settings.monitor_kapasitas === true && !v.takAda);

async function muat() {
  if (!adalahAdmin() || v.memuat) return;
  const ini = v = { ...(v.sumber === store.backend ? v : kosong()), memuat: true, galat: '' };
  try { ini.data = await rpc('get_kapasitas_database_admin'); } catch (e) { if (e.takAda) ini.takAda = true; else ini.galat = e.message; }
  ini.memuat = false; if (v === ini) app.gambar();
}
function meteran(judul, m, ket) {
  const [kelas, label] = status(m.persen), persen = `${m.persen > 0 && m.persen < 0.1 ? '<0,1' : angka(m.persen, 1)}%`;
  return html`<div class="meteran ${kelas}"><div class="flex flex-wrap items-center justify-between gap-2"><h3>${judul}</h3><span class="cap ${{ penuh: 'cap-merah', waspada: 'cap-emas' }[kelas] || 'cap-hijau'}">${label}</span></div>
    <div class="bar mt-2" role="progressbar" aria-label="${judul}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.min(100, Math.round(m.persen))}" aria-valuetext="${persen} terpakai"><span style="width:${Math.min(100, m.persen)}%"></span></div>
    <p class="mt-2 angka"><b>${ukuran(m.terpakai)} terpakai</b> (${persen}) • <span class="utuh">Sisa ${ukuran(m.sisa)}</span></p><p class="text-sm text-slate-600 angka">${ket}</p></div>`;
}
function isi() {
  if (!siap()) return html`<div class="siaga mt-3"><b>Database belum diperbarui.</b> Jalankan <span class="break-all">migrasi-monitor-kapasitas-db.sql</span> di SQL Editor Supabase agar status kapasitas dapat ditampilkan.</div>`;
  const d = v.sumber === store.backend && v.data, galat = v.galat && html`<div class="siaga mt-3"><b>Kapasitas gagal dimuat.</b> ${v.galat}</div>`;
  if (!d) return galat || html`<p class="text-slate-600 mt-3" aria-busy="true">Memeriksa kapasitas…</p>`;
  return html`${galat}<div class="grid gap-3 md:grid-cols-2 mt-3">${meteran('Database (batas 500 MB)', d.database, `Data portal: ${ukuran(d.database.portal)} • Sistem bawaan Supabase: ${ukuran(d.database.sistem)}`)}
      ${meteran('File Storage (batas 1 GB)', d.storage, d.storage.terbaca ? `${angka(d.storage.jumlah_file, 0)} file tersimpan` : 'Storage tidak terbaca, dianggap kosong')}</div>
    <button type="button" id="tombol-kapasitas" class="tombol tombol-garis tombol-kecil mt-3" data-act="kapasitasRinci" aria-expanded="${String(buka)}" aria-controls="rinci-kapasitas">${ikon(buka ? 'chevron-up' : 'chevron-down', 'w-4 h-4')}${buka ? 'Tutup' : 'Lihat'} rincian data per fitur</button>
    <div id="rinci-kapasitas" class="rinci-kapasitas" ${!buka && html`hidden`}>${d.tabel.map((t) => html`<div><span class="min-w-0 break-words">${NAMA[t.tabel] || t.tabel.replace(/_/g, ' ')}</span><span class="angka text-slate-600">${angka(t.baris, 0)} baris</span><b class="angka">${ukuran(t.ukuran)}</b></div>`)}</div>`;
}
export function kartuKapasitas() {
  if (!adalahAdmin()) return '';
  const d = v.sumber === store.backend && v.data, simulasi = !store.backend.online;
  return html`<section class="kartu lg:col-span-2" aria-label="Kapasitas Server"><div class="flex flex-wrap items-start justify-between gap-3"><div><h2>Kapasitas Server (Supabase) ${simulasi && html`<span class="cap cap-emas">${store.uji ? 'Simulasi Uji Coba' : 'Data contoh'}</span>`}</h2><p class="text-sm text-slate-600 mt-1">${d ? `Terakhir dicek ${waktuWIB(d.waktu)}` : 'Batas paket gratis Supabase'}</p></div>
    <button type="button" id="muat-kapasitas" class="tombol tombol-garis tombol-kecil" data-act="kapasitasMuat">${ikon('refresh-cw', 'w-4 h-4')}Muat Ulang</button></div>${isi()}
    <p class="text-sm text-slate-600 mt-3">Kuota lalu lintas data (Egress 5 GB/bulan) dipantau melalui Dashboard Supabase → Usage.</p></section>`;
}
/** Diperiksa sekali saat Pengaturan dibuka; selanjutnya lewat tombol Muat Ulang. */
export const cekKapasitas = () => { if (adalahAdmin() && siap() && (v.sumber !== store.backend || (!v.data && !v.galat && !v.memuat))) muat(); };
export const aksiKapasitas = {
  kapasitasRinci() { buka = !buka; app.gambar(); },
  async kapasitasMuat() {
    // SQL mungkin baru saja dijalankan: penandanya dibaca ulang dulu.
    if (!siap()) { await muatData(); v = kosong(); if (!siap()) return app.gambar(); }
    await muat();
  },
};
