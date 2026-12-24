import { html, ikon, namaBulan, tglPendek, linkWA } from '../lib/util.js';
import { kepala, kosong, pilih, formulir, konfirmasi, dialog } from '../lib/ui.js';
import { store, bolehWarga, adalahAdmin } from '../data/store.js';
import { app, kerjakan } from '../lib/app.js';
import { GRUP, hitungMulaiIpl } from '../lib/logic.js';
import { unduhTemplate, bacaImpor } from '../lib/excel.js';

const v = { cari: '', status: '', grup: '' }, CAP = { Aktif: 'cap-hijau', Kosong: '', Pindah: 'cap-emas' };
function form(w) {
  formulir({ judul: w ? `Ubah rumah ${w.no_rumah}` : 'Tambah warga', nilai: w ? { ...w, grup_ronda: w.grup_ronda || '' } : { status: 'Aktif', mulai_ipl: store.db.settings.periode_mulai },
    fields: [{ nama: 'no_rumah', label: 'Nomor rumah / blok', wajib: 1, contoh: 'mis. C5/12' }, { nama: 'nama', label: 'Nama kepala keluarga' }, { nama: 'no_hp', label: 'No. HP (opsional)', tipe: 'tel', bantuan: 'Hanya terlihat oleh pengurus.' }, { nama: 'status', label: 'Status hunian', tipe: 'select', opsi: ['Aktif', 'Kosong', 'Pindah'], bantuan: 'Kosong dan Pindah tidak ditagih IPL.' },
      { nama: 'tanggal_masuk', label: 'Tanggal masuk', tipe: 'date', bantuan: 'Masuk tgl 1–15: wajib IPL bulan berikutnya. Tgl 16–31: dua bulan berikutnya.' }, { nama: 'mulai_ipl', label: 'Mulai wajib IPL', tipe: 'month', wajib: 1, contoh: '2027-01', bantuan: 'Terisi otomatis dari tanggal masuk, tetap bisa diubah.' }, { nama: 'grup_ronda', label: 'Group ronda', tipe: 'select', opsi: [['', 'Tidak Ada'], ...GRUP.map((g) => [g, `Group ${g}`])] }],
    saatInput(e, f) { if (e.target.name === 'tanggal_masuk' && e.target.value) f.elements.mulai_ipl.value = hitungMulaiIpl(e.target.value); },
    simpan: (n) => kerjakan('simpan_warga', { p: { ...n, id: w?.id, tanggal_masuk: n.tanggal_masuk || null, grup_ronda: n.grup_ronda || null } }, 'Data warga tersimpan.') });
}
async function pratinjau(file) {
  const hasil = await bacaImpor(file, store.db), ok = hasil.filter((r) => !r.galat.length), salah = hasil.length - ok.length;
  dialog({ judul: 'Pratinjau impor', lebar: 'dialog-lebar', isi: html`<div class="flex flex-wrap gap-2 mb-3"><span class="cap cap-hijau">${ok.filter((r) => !r.lama).length} rumah baru</span><span class="cap cap-navy">${ok.filter((r) => r.lama).length} diperbarui</span>${salah ? html`<span class="cap cap-merah">${salah} baris bermasalah, dilewati</span>` : ''}</div>
    <div class="gulir border border-slate-200 rounded-xl max-h-[52vh] overflow-y-auto"><table class="tabel !text-sm"><thead><tr><th>Baris</th><th>Hasil</th><th>Rumah</th><th>Nama</th><th>Status</th><th>Masuk</th><th>Mulai IPL</th><th>Group</th></tr></thead><tbody>${[...hasil].sort((a, b) => b.galat.length - a.galat.length).map((r) => html`<tr><td>${r.baris}</td><td>${r.galat.length ? html`<span class="text-red-700 font-semibold">${r.galat.join('. ')}</span>` : r.lama ? 'Perbarui' : 'Baru'}</td><td class="font-semibold">${r.data.no_rumah || '-'}</td><td>${r.data.nama}</td><td>${r.data.status}</td><td>${tglPendek(r.data.tanggal_masuk)}</td><td>${r.data.mulai_ipl}</td><td>${r.data.grup_ronda || '-'}</td></tr>`)}</tbody></table></div>`,
    kaki: html`<button class="tombol tombol-garis" data-tutup>Batal</button><button class="tombol tombol-utama" data-act="simpan" ${!ok.length && html`disabled`}>Simpan ${ok.length} rumah</button>`,
    aksi: { simpan: async (_, d) => { await kerjakan('impor_warga', { p_baris: ok.map((r) => r.data) }, `${ok.length} rumah berhasil diimpor.`); d.close(); } } });
}
export default {
  render() {
    const db = store.db, k = bolehWarga(), daftar = db.warga.filter((w) => (!v.status || w.status === v.status) && (!v.grup || w.grup_ronda === v.grup) && (w.no_rumah + ' ' + w.nama).toLowerCase().includes(v.cari.toLowerCase())), n = (s) => db.warga.filter((w) => w.status === s).length;
    return html`${kepala('Data Warga & Rumah', `${db.warga.length} rumah: ${n('Aktif')} aktif, ${n('Kosong')} kosong, ${n('Pindah')} pindah.`, k && html`<button class="tombol tombol-utama" data-act="tambah">${ikon('user-plus')}Tambah warga</button><button class="tombol tombol-garis" data-act="template">${ikon('file-spreadsheet')}Download Template Excel</button><label class="tombol tombol-garis" tabindex="0">${ikon('upload')}Impor Excel/CSV<input type="file" id="berkas" accept=".xlsx,.xls,.csv" class="sr-only" data-ubah="impor"></label>`)}
      <div class="flex flex-wrap gap-2 mb-3"><input id="cari-warga" type="search" class="isian flex-1 min-w-[180px] !min-h-[42px]" placeholder="Cari nama atau nomor rumah" aria-label="Cari warga" data-ketik="cari" value="${v.cari}">${pilih('st-warga', 'status', v.status, [['', 'Semua status'], ['Aktif', 'Aktif'], ['Kosong', 'Kosong'], ['Pindah', 'Pindah']], 'Saring status')}${pilih('gr-warga', 'grup', v.grup, [['', 'Semua group'], ...GRUP.map((g) => [g, `Group ${g}`])], 'Saring group ronda')}</div>
      <div class="kartu kartu-rapat">${daftar.length ? html`<div class="daftar">${daftar.map((w) => html`<div><b class="text-navy w-[62px] flex-none">${w.no_rumah}</b><div class="flex-1 min-w-0"><p class="font-semibold">${w.nama || html`<span class="text-slate-500">Tidak berpenghuni</span>`}</p><p class="text-sm text-slate-600">${w.status === 'Aktif' ? `Wajib IPL sejak ${namaBulan(w.mulai_ipl)}${w.grup_ronda ? `, Ronda Group ${w.grup_ronda}` : ''}` : 'Tidak ditagih IPL'}</p>${w.no_hp && html`<a class="text-sm font-semibold text-navy underline underline-offset-4" href="${linkWA(w.no_hp, '')}" target="_blank" rel="noopener">${w.no_hp}</a>`}</div><span class="cap ${CAP[w.status]}">${w.status}</span>${k && html`<span class="flex -mr-2"><button class="tombol-ikon" data-act="ubah" data-id="${w.id}" aria-label="Ubah ${w.no_rumah}">${ikon('pencil')}</button>${adalahAdmin() && html`<button class="tombol-ikon hapus" data-act="hapus" data-id="${w.id}" aria-label="Hapus ${w.no_rumah}">${ikon('trash-2')}</button>`}</span>`}</div>`)}</div>`
        : kosong('users', db.warga.length ? 'Tidak ada yang cocok' : 'Belum ada data rumah', db.warga.length ? 'Ubah kata pencarian atau saringannya.' : k ? 'Tambahkan satu per satu, atau unduh template Excel lalu impor sekaligus.' : 'Pengurus belum memasukkan data rumah.')}</div>`;
  },
  ubah: { cari(x) { v.cari = x; app.gambar(); }, status(x) { v.status = x; app.gambar(); }, grup(x) { v.grup = x; app.gambar(); }, async impor(_, el) { const f = el.files[0]; if (!f) return; const { sibuk } = await import('../lib/ui.js'); await sibuk(el.parentElement, () => pratinjau(f)); el.value = ''; } },
  aksi: {
    tambah: () => form(), ubah: (b) => form(store.db.warga.find((w) => w.id === b.dataset.id)), template: () => unduhTemplate(store.db),
    async hapus(b) { const w = store.db.warga.find((x) => x.id === b.dataset.id); if (await konfirmasi(`Hapus rumah ${w.no_rumah}?`, 'Gunakan hanya untuk data yang salah input. Bila warganya pindah, ubah statusnya menjadi Kosong atau Pindah.', { ya: 'Hapus', bahaya: true })) await kerjakan('hapus_warga', { p_id: w.id }, `Rumah ${w.no_rumah} dihapus.`); },
  },
};
