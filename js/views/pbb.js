import { html, ikon, unduhBlob } from '../lib/util.js?v=20261231-12';
import { kepala, kosong, formulir, konfirmasi, toast } from '../lib/ui.js?v=20261231-12';
import { store, rpc, bolehPbb } from '../data/store.js?v=20261231-12';
import { app } from '../lib/app.js?v=20261231-12';
import { JUDUL_PBB, periksaPdf, ukuranBerkas, namaAcak } from '../lib/pbb.js?v=20261231-12';

// Keterangan dokumen, berkas PDF, dan penampilnya baru dimuat saat halaman ini dibuka. Penampil dilepas saat halaman ditinggalkan;
// berkasnya tetap di memori selama tab terbuka, jadi membuka lagi halaman ini tidak mengunduh ulang.
const awal = () => ({ sumber: store.backend, siap: false, dok: null, galat: '', takAda: false, memuat: false, pdf: null, galatPdf: '' });
let v = { sumber: null }, berkas = { path: '', blob: null, url: '', janji: null };
const diSini = () => /^#\/?pbb(\/|$)/.test(location.hash);
const segarkan = () => { if (diSini()) app.gambar(); };

function lepasPdf() { v.pdf?.tutup(); v.pdf = null; v.galatPdf = ''; }
function pakaiBerkas(path, blob) {
  if (berkas.url) { const lama = berkas.url; setTimeout(() => URL.revokeObjectURL(lama), 30000); }
  berkas = { path, blob, url: blob ? URL.createObjectURL(blob) : '', janji: null };
}
/** Berkas asli apa adanya, diunduh sekali saja. */
function ambilBerkas() {
  const path = v.dok.file_path; if (berkas.path === path && berkas.blob) return Promise.resolve(berkas.blob);
  if (berkas.path !== path) pakaiBerkas(path, null);
  const ini = berkas; return ini.janji ?? (ini.janji = store.backend.pbb.berkas(path).then((b) => { if (berkas === ini) pakaiBerkas(path, b); return b; }).finally(() => { ini.janji = null; }));
}
async function muat() {
  const ini = v = { ...awal(), memuat: true };
  try {
    const d = await store.backend.pbb.baca(); if (!d?.ok) throw new Error('Sesi berakhir. Silakan masuk kembali.');
    ini.dok = d.dokumen; ini.siap = true;
    if (d.sisa?.length && bolehPbb()) store.backend.pbb.buang(d.sisa).catch(() => {});   // berkas lama yang dulu gagal terhapus
  } catch (e) { if (e.takAda) ini.takAda = true; else ini.galat = e.message; }
  ini.memuat = false; if (v === ini) segarkan();
}
async function tampilkan() {
  const ini = v; if (ini.pdf || ini.galatPdf || ini.membuka) return; ini.membuka = true;
  try {
    const [blob, { bukaPdf }] = await Promise.all([ambilBerkas(), import('../lib/penampil-pdf.js?v=20261231-12')]), pdf = await bukaPdf(blob);
    if (v !== ini || !diSini()) pdf.tutup(); else ini.pdf = pdf;
  } catch (e) { console.warn(e); ini.galatPdf = /fetch|import|module/i.test(e.message) ? 'Penampil dokumen gagal dimuat. Periksa koneksi internet Anda.' : e.message; }
  ini.membuka = false; if (v === ini) segarkan();
}
// Penampil dan memorinya dilepas begitu pindah halaman.
addEventListener('hashchange', () => { if (!diSini() && v.sumber) { lepasPdf(); v = { sumber: null }; } });

function form() {
  const ada = v.dok, id = 'f-berkas'; let salah = '';
  const d = formulir({ judul: ada ? 'Ganti PDF PBB' : 'Unggah PDF PBB', tombol: ada ? 'Simpan' : 'Unggah PDF', nilai: ada || {}, fields: [
    { tipe: 'info', isi: html`<label for="${id}">File PDF${ada ? ' baru (opsional)' : html` <span class="text-red-700" aria-hidden="true">*</span>`}</label><input class="isian isian-berkas" type="file" id="${id}" accept=".pdf,application/pdf" ${!ada && html`required`} aria-describedby="${id}-b"><p class="bantuan" id="${id}-b">Maksimal 5 MB. File disimpan utuh tanpa dikompres.${ada && ' Kosongkan bila hanya mengubah judul atau catatan. File lama otomatis dihapus.'}</p><p class="ket-berkas" id="${id}-k" role="status" hidden></p>` },
    { nama: 'judul', label: 'Judul (opsional)', lebar: 1, contoh: JUDUL_PBB }, { nama: 'catatan', label: 'Catatan singkat (opsional)', tipe: 'textarea', lebar: 1, contoh: 'Misalnya: cari nama Anda, lalu catat nomor NOP-nya.' }],
  async simpan(n) {
    if (n.judul.length > 100) throw new Error('Judul maksimal 100 huruf.'); if (n.catatan.length > 300) throw new Error('Catatan maksimal 300 huruf.');
    const f = d.querySelector('#' + id).files[0]; if (salah) throw new Error(salah);
    if (!f) { if (!ada) throw new Error('Pilih file PDF terlebih dahulu.'); await rpc('simpan_dokumen_pbb', { p: n }); v.dok = { ...v.dok, ...n }; segarkan(); toast('Keterangan dokumen tersimpan.'); return; }
    await periksaPdf(f);
    const path = namaAcak(), { pbb } = store.backend; await pbb.unggah(path, f.type ? f : new File([f], f.name, { type: 'application/pdf' }));
    let lama;
    // Bila pencatatan gagal, berkas yang baru dikirim dibuang lagi. Server menolak menghapus berkas yang ternyata sudah aktif.
    try { lama = await rpc('simpan_dokumen_pbb', { p: { ...n, file_path: path, file_name: f.name } }); } catch (e) { await pbb.buang([path]).catch(() => {}); throw e; }
    if (lama) await pbb.buang([lama]).catch(() => {});   // gagal: dibersihkan otomatis saat pengurus membuka halaman ini lagi
    lepasPdf(); pakaiBerkas(path, f); v = { ...awal(), siap: true, dok: { ...n, file_path: path, file_name: f.name, file_size: f.size } }; segarkan(); toast(ada ? 'PDF berhasil diganti.' : 'PDF berhasil diunggah.');
  } });
  d.querySelector('#' + id).addEventListener('change', async (e) => {
    const f = e.target.files[0], k = d.querySelector(`#${id}-k`); salah = ''; d.querySelector('.galat').hidden = true; k.hidden = !f; if (!f) return;
    try { await periksaPdf(f); } catch (x) { if (e.target.files[0] === f) salah = x.message; }
    if (e.target.files[0] !== f) return; k.textContent = salah || `${f.name} • ${ukuranBerkas(f.size)}`; k.classList.toggle('salah', !!salah); e.target.setAttribute('aria-invalid', String(!!salah));
  });
}
async function hapus() {
  if (!await konfirmasi('Hapus dokumen PBB?', `"${v.dok.file_name}" tidak akan bisa dilihat atau diunduh warga lagi. File di penyimpanan ikut dihapus dan tidak bisa dikembalikan.`, { ya: 'Hapus', bahaya: true })) return;
  const path = await rpc('hapus_dokumen_pbb'); lepasPdf(); pakaiBerkas('', null); v = { ...awal(), siap: true }; segarkan();
  try { await store.backend.pbb.buang([path]); toast('Dokumen dihapus.'); } catch { toast('Dokumen sudah tidak tampil di portal, tetapi filenya belum terhapus dari penyimpanan. Buka lagi halaman ini 10 menit lagi untuk membersihkannya.', 'galat'); }
}

function pratinjau() {
  if (v.galatPdf) return html`<div class="kartu">${kosong('file-warning', 'Pratinjau tidak bisa ditampilkan', v.galatPdf, html`<button type="button" class="tombol tombol-garis mt-3" data-act="ulangPdf">Coba lagi</button>`)}</div>`;
  return html`<div id="wadah-pdf" class="pdf pdf-tunggu"><p>Menyiapkan pratinjau…</p></div>`;
}
function isi() {
  if (v.takAda) return bolehPbb() ? html`<div class="siaga"><b>Database belum diperbarui.</b> Jalankan <span class="break-all">migrasi-dokumen-pbb.sql</span> di SQL Editor Supabase agar dokumen PBB bisa diunggah.</div>` : html`<div class="kartu">${kosong('file-text', 'Dokumen NOP PBB belum tersedia.')}</div>`;
  if (v.galat) return html`<div class="kartu">${kosong('circle-alert', 'Dokumen gagal dimuat', v.galat, html`<button type="button" class="tombol tombol-garis mt-3" data-act="ulang">Coba lagi</button>`)}</div>`;
  if (!v.siap) return html`<div class="kartu" aria-busy="true">${kosong('file-text', 'Memuat dokumen…')}</div>`;
  if (!v.dok) return html`<div class="kartu">${bolehPbb() ? kosong('file-up', 'Dokumen NOP PBB belum tersedia.', 'Unggah satu file PDF supaya warga bisa melihat dan mengunduhnya dari sini.', html`<button type="button" class="tombol tombol-utama mt-3" data-act="unggah">${ikon('upload')}Unggah PDF PBB</button>`) : kosong('file-text', 'Dokumen NOP PBB belum tersedia.')}</div>`;
  const x = v.dok, url = berkas.path === x.file_path && berkas.url;
  return html`<section class="kartu pbb-kartu"><div class="pbb-ket"><span class="pbb-ikon">${ikon('file-text', 'w-6 h-6')}</span><div class="min-w-0"><h2>${x.judul || JUDUL_PBB}</h2><p class="pbb-berkas">${x.file_name} <span class="whitespace-nowrap">• ${ukuranBerkas(x.file_size)}</span></p>${x.catatan && html`<p class="pbb-catatan">${x.catatan}</p>`}</div></div>
    <div class="pbb-aksi"><button type="button" class="tombol tombol-utama" data-act="unduh">${ikon('download')}Unduh PDF</button>${url && html`<a class="tombol tombol-garis" href="${url}" target="_blank" rel="noopener">${ikon('external-link')}Buka di tab baru</a>`}${bolehPbb() && html`<button type="button" class="tombol tombol-garis" data-act="unggah">${ikon('upload')}Ganti PDF</button><button type="button" class="tombol tombol-garis pbb-hapus" data-act="hapus">${ikon('trash-2')}Hapus</button>`}</div></section>${pratinjau()}`;
}

export default {
  render: () => html`${kepala('Data PBB', 'Referensi NOP PBB warga Blok C.')}${v.sumber === store.backend ? isi() : html`<div class="kartu" aria-busy="true">${kosong('file-text', 'Memuat dokumen…')}</div>`}`,
  setelah(akar) {
    if (v.sumber !== store.backend) return void muat();
    if (!v.dok) return;
    if (v.pdf) akar.querySelector('#wadah-pdf')?.replaceWith(v.pdf.el); else tampilkan();
  },
  aksi: {
    ulang: () => muat(), ulangPdf() { v.galatPdf = ''; app.gambar(); },
    async unduh() { unduhBlob(await ambilBerkas(), v.dok.file_name); },
    unggah: form, hapus,
  },
};
