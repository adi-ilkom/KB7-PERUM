import { html, ikon, rp, tglHari } from '../lib/util.js?v=20261226-11';
import { kepala, kosong, formulir, konfirmasi } from '../lib/ui.js?v=20261226-11';
import { store, hariIni, bolehPengumuman } from '../data/store.js?v=20261226-11';
import { kerjakan } from '../lib/app.js?v=20261226-11';

const tombol = (id, judul) => html`<span class="flex -mr-2 -mt-2"><button class="tombol-ikon" data-act="ubahAgenda" data-id="${id}" aria-label="Ubah ${judul}">${ikon('pencil')}</button><button class="tombol-ikon hapus" data-act="hapusAgenda" data-id="${id}" aria-label="Hapus ${judul}">${ikon('trash-2')}</button></span>`;
const kartu = (k) => html`<article class="kartu"><div class="flex justify-between gap-2"><h3>${k.judul}</h3>${bolehPengumuman() && tombol(k.id, k.judul)}</div><p class="text-[15px] text-slate-600 mt-1">${tglHari(k.tanggal)}${k.lokasi && `, ${k.lokasi}`}</p>${k.keterangan && html`<p class="mt-2 whitespace-pre-line break-words">${k.keterangan}</p>`}${k.estimasi || k.realisasi ? html`<div class="flex flex-wrap gap-2 mt-3">${k.estimasi ? html`<span class="cap cap-navy">Estimasi ${rp(k.estimasi)}</span>` : ''}${k.realisasi ? html`<span class="cap cap-hijau">Realisasi ${rp(k.realisasi)}</span>` : ''}</div>` : ''}</article>`;
function agenda() {
  const h = hariIni(), d = [...store.db.kegiatan].sort((a, b) => a.tanggal.localeCompare(b.tanggal)), nanti = d.filter((k) => k.tanggal >= h), lalu = d.filter((k) => k.tanggal < h).reverse();
  if (!d.length) return html`<div class="kartu">${kosong('calendar-days', 'Belum ada agenda', 'Agenda dan pengumuman warga akan tampil di sini.')}</div>`;
  return html`${nanti.length ? html`<h2 class="font-bold text-navy mb-2">Akan datang</h2><div class="grid gap-3 md:grid-cols-2 mb-6">${nanti.map(kartu)}</div>` : ''}${lalu.length ? html`<h2 class="font-bold text-navy mb-2">Sudah terlaksana</h2><div class="grid gap-3 md:grid-cols-2">${lalu.map(kartu)}</div>` : ''}`;
}
const formAgenda = (k) => formulir({ judul: k ? 'Ubah agenda' : 'Tambah agenda', nilai: k || { tanggal: hariIni() }, fields: [{ nama: 'judul', label: 'Judul', wajib: 1, lebar: 1 }, { nama: 'tanggal', label: 'Tanggal', tipe: 'date', wajib: 1 }, { nama: 'lokasi', label: 'Lokasi' }, { nama: 'keterangan', label: 'Keterangan', tipe: 'textarea', lebar: 1 }, { nama: 'estimasi', label: 'Estimasi anggaran', tipe: 'rupiah' }, { nama: 'realisasi', label: 'Realisasi anggaran', tipe: 'rupiah', bantuan: 'Hanya informasi. Uang keluar tetap dicatat di Keuangan.' }], simpan: (n, kode) => kerjakan('simpan_kegiatan', { p: { ...n, id: k?.id, client_request_id: k ? undefined : kode } }, 'Agenda tersimpan.') });
const cari = (b) => store.db.kegiatan.find((x) => x.id === b.dataset.id);
export default {
  render: () => html`${kepala('Kegiatan Warga', 'Agenda dan pengumuman kegiatan Blok C.', bolehPengumuman() && html`<button class="tombol tombol-utama" data-act="tambahAgenda">${ikon('plus')}Tambah agenda</button>`)}${agenda()}`,
  aksi: {
    tambahAgenda: () => formAgenda(), ubahAgenda: (b) => formAgenda(cari(b)),
    async hapusAgenda(b) { const x = cari(b); if (await konfirmasi(`Hapus "${x.judul}"?`, 'Data yang dihapus tidak bisa dikembalikan.', { ya: 'Hapus', bahaya: true })) await kerjakan('hapus_kegiatan', { p_id: x.id }, 'Berhasil dihapus.'); },
  },
};
