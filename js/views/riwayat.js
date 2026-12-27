import { html, ikon, waktuWIB } from '../lib/util.js?v=20261227-33';
import { kepala, kosong, pilih, sibuk } from '../lib/ui.js?v=20261227-33';
import { store } from '../data/store.js?v=20261227-33';
import { app } from '../lib/app.js?v=20261227-33';
import { akhirDari } from '../lib/lawas.js?v=20261227-33';
const v = { daftar: [], untuk: null, habis: false, pelaku: '', galat: '', cari: '' }, N = 100;
const CAP = { Hapus: 'cap-merah', Peringatan: 'cap-merah', 'Buka Buku': 'cap-merah', 'Batal Konfirmasi': 'cap-merah', Ubah: 'cap-emas', Tambah: 'cap-hijau', Konfirmasi: 'cap-hijau' };
async function muat(lanjut) {
  const db = store.db; try { const d = await store.backend.audit(lanjut ? akhirDari(v.daftar).id : null, N); v.daftar = lanjut ? [...v.daftar, ...d] : d; v.habis = d.length < N; v.galat = ''; } catch (e) { v.galat = e.message; }
  v.untuk = db; app.gambar();
}
export default {
  render() {
    const semua = v.daftar.map((a) => a.pelaku === 'Master Admin' ? { ...a, pelaku: 'Admin' } : a), pelaku = [...new Set([...semua.map((a) => a.pelaku), v.pelaku])].filter(Boolean).sort((a, b) => a.localeCompare(b, 'id'));
    const d = semua.filter((a) => (!v.pelaku || a.pelaku === v.pelaku) && (a.ringkasan + a.modul).toLowerCase().includes(v.cari.toLowerCase())), siap = v.untuk === store.db;
    return html`${kepala('Riwayat Perubahan', 'Setiap penambahan, perubahan, penghapusan, dan konfirmasi tercatat permanen di sini dan tidak bisa dihapus siapa pun.')}<div class="flex flex-wrap gap-2 mb-3"><input id="cari-log" type="search" class="isian flex-1 min-w-[180px] !min-h-[42px]" placeholder="Cari di riwayat" aria-label="Cari riwayat" data-ketik="cari" value="${v.cari}">${pilih('pelaku', 'pelaku', v.pelaku, [['', 'Semua pelaku'], ...pelaku.map((x) => [x, x])], 'Saring pelaku')}</div>
      <div class="kartu kartu-rapat">${v.galat ? kosong('circle-alert', 'Riwayat gagal dimuat', v.galat) : !siap && !v.daftar.length ? kosong('history', 'Memuat riwayat…') : d.length ? html`<div class="daftar">${d.map((a) => html`<div class="!items-start !block"><p class="flex flex-wrap items-center gap-2 text-sm"><b class="text-navy">${a.pelaku}</b><span class="cap ${CAP[a.aksi]}">${a.aksi}</span><span class="text-slate-600">${a.modul}, ${waktuWIB(a.waktu)}</span></p><p class="mt-1 break-words">${a.ringkasan}</p></div>`)}</div>` : kosong('history', 'Tidak ada catatan', 'Belum ada perubahan yang cocok dengan pilihan ini.')}${siap && !v.habis && !v.galat && html`<button class="tombol tombol-garis m-3" data-act="lanjut">${ikon('chevron-down')}Muat yang lebih lama</button>`}</div>`;
  },
  setelah() { if (v.untuk !== store.db && !v.galat) sibuk(document.createElement('i'), () => muat()); },
  ubah: { cari(x) { v.cari = x; app.gambar(); }, pelaku(x) { v.pelaku = x; app.gambar(); } },
  aksi: { lanjut: () => muat(true) },
};
