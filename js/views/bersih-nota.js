// Kartu Bersihkan Foto Nota di Pengaturan. Hanya Master Admin, hanya tahun yang sudah lewat menurut tanggal server.
// Server memeriksa ulang di bersihkan_foto_nota dan di policy Storage (boleh_hapus_nota).
import { html, ikon } from '../lib/util.js?v=20261230-12';
import { konfirmasi, pilih, toast } from '../lib/ui.js?v=20261230-12';
import { store, rpc, muatData, adalahAdmin } from '../data/store.js?v=20261230-12';
import { app } from '../lib/app.js?v=20261230-12';
import { aksiKapasitas } from './kapasitas.js?v=20261230-12';

const kosong = () => ({ sumber: store.backend, data: null, galat: '', takAda: false, memuat: false, tahun: '' });
let v = { sumber: null };
const angka = (n) => n.toLocaleString('id-ID', { maximumFractionDigits: 1 });
const ukuran = (b) => b < 1048576 ? `${angka(Math.round(b / 1024))} KB` : `${angka(b / 1048576)} MB`;
const kini = () => v.sumber === store.backend;
const terpilih = () => { const d = kini() && v.data?.daftar || []; return d.find((x) => String(x.tahun) === v.tahun) || d[0]; };
/** Foto yang tersimpan, ditambah catatan yang filenya sudah hilang tetapi belum ditandai karena terputus. */
const sisa = (d) => d ? d.jumlah + d.tertunda : 0;

async function muat() {
  if (!adalahAdmin() || kini() && v.memuat) return;
  const ini = v = { ...(kini() ? v : kosong()), memuat: true, galat: '', takAda: false };
  try { ini.data = await rpc('get_foto_nota_lama'); } catch (e) { if (e.takAda) ini.takAda = true; else ini.galat = e.message; }
  ini.memuat = false; if (v === ini) app.gambar();
}
function ringkasan(d) {
  if (!sisa(d)) return html`<p class="nota-selesai mt-3">${ikon('circle-check', 'w-5 h-5')}<span>Foto nota tahun ${d.tahun} sudah terhapus (penyimpanan dibersihkan).</span></p>`;
  return html`<p class="mt-3 angka"><b>${angka(d.jumlah)} foto nota</b> tahun ${d.tahun} tersimpan${d.jumlah > 0 && ` (${ukuran(d.ukuran)})`}.</p>${d.tertunda > 0 && html`<p class="text-sm text-slate-600 mt-1">${angka(d.tertunda)} catatan belum ditandai karena pembersihan sebelumnya terputus. Tekan tombol di bawah untuk menyelesaikannya.</p>`}`;
}
function isi() {
  if (kini() && v.takAda) return html`<div class="siaga mt-3"><b>Database belum diperbarui.</b> Jalankan <span class="break-all">migrasi-bersih-nota.sql</span> di SQL Editor Supabase, lalu muat ulang halaman ini.</div>`;
  if (kini() && v.galat) return html`<div class="siaga mt-3"><b>Data foto nota gagal dimuat.</b> ${v.galat}<br><button type="button" class="tombol tombol-garis tombol-kecil mt-2" data-act="notaMuat">Coba lagi</button></div>`;
  if (!kini() || !v.data) return html`<p class="text-slate-600 mt-3" aria-busy="true">Memeriksa foto nota…</p>`;
  const { daftar, tahun_sekarang: th, terkunci } = v.data, d = terpilih();
  return html`${d ? html`<div class="mt-3">${pilih('tahun-nota', 'tahunNota', d.tahun, daftar.map((x) => [x.tahun, `Tahun ${x.tahun}`]), 'Pilih tahun foto nota')}</div>${ringkasan(d)}` : html`<p class="text-slate-600 mt-3">Belum ada foto nota dari tahun sebelumnya.</p>`}
    <button type="button" id="tombol-bersih-nota" class="tombol tombol-garis !text-red-700 mt-3" data-act="notaBersihkan" ${!sisa(d) && html`disabled`}>${ikon('trash-2')}${d ? `Bersihkan Foto Nota ${d.tahun}` : 'Bersihkan Foto Nota'}</button>
    <p class="text-sm text-slate-600 mt-3">${ikon('lock', 'w-4 h-4 inline-block align-text-bottom')} Foto nota tahun berjalan (${th}) dikunci dan tidak bisa dihapus${terkunci > 0 && `. Saat ini ada ${angka(terkunci)} foto`}.</p>`;
}
export function kartuBersihNota() {
  if (!adalahAdmin()) return '';
  return html`<section class="kartu lg:col-span-2" aria-label="Bersihkan Foto Nota"><h2>Bersihkan Foto Nota Tahun Sebelumnya</h2><p class="text-[15px] text-slate-600 mt-1">Menghapus file foto nota lama supaya penyimpanan Supabase lega. Angka, tanggal, penerima, dan saldo tidak berubah.</p>${isi()}</section>`;
}
/** Diperiksa sekali saat Pengaturan dibuka. */
export const cekBersihNota = () => { if (adalahAdmin() && (!kini() || (!v.data && !v.galat && !v.takAda && !v.memuat))) muat(); };
export const ubahBersihNota = { tahunNota(x) { v.tahun = x; app.gambar(); } };
export const aksiBersihNota = {
  notaMuat: muat,
  async notaBersihkan() {
    const d = terpilih(); if (!sisa(d)) return;
    const { tahun } = d, args = { p_tahun: tahun };
    if (!await konfirmasi(`Bersihkan foto nota ${tahun}?`, html`${d.jumlah > 0 ? `${angka(d.jumlah)} file foto nota tahun ${tahun} akan dihapus permanen dari Supabase` : `Catatan foto nota tahun ${tahun} akan ditandai sudah dibersihkan`} untuk menghemat penyimpanan. <b>Angka transaksi, tanggal, penerima, dan saldo tetap utuh 100%.</b><br><br>Fotonya tidak bisa dikembalikan dan tidak ikut di Backup JSON. Simpan dulu fotonya bila masih diperlukan.`, { ya: 'Ya, hapus fotonya', bahaya: true })) return;
    let galat = null, belum = 0;
    try {
      const { berkas } = await rpc('bersihkan_foto_nota', args);
      if (berkas.length) {
        try { await store.backend.nota.buangBanyak(berkas); } catch (e) { galat = e; }
        // Dipanggil lagi walaupun ada yang gagal, supaya catatan yang filenya sudah hilang tidak menunjuk ke foto kosong.
        belum = (await rpc('bersihkan_foto_nota', args)).berkas.length;
      }
    } catch (e) { galat = galat || e; }
    // Kegagalan menyegarkan tampilan tidak mengubah hasil pembersihan.
    await muatData().catch(() => {}); await muat(); aksiKapasitas.kapasitasMuat().catch(() => {});
    if (galat || belum) throw new Error(`${belum ? `${angka(belum)} foto belum terhapus.` : 'Pembersihan belum selesai.'} ${galat ? galat.message + ' ' : ''}Tekan tombol Bersihkan lagi untuk melanjutkan.`);
    toast(`Foto nota tahun ${tahun} sudah dibersihkan.`);
  },
};
