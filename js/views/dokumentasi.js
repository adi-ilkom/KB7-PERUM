import { html, ikon, tgl, idYoutube } from '../lib/util.js?v=20261226-12';
import { kepala, subTab, kosong, formulir, konfirmasi } from '../lib/ui.js?v=20261226-12';
import { store, hariIni, bolehPengumuman } from '../data/store.js?v=20261226-12';
import { app, kerjakan } from '../lib/app.js?v=20261226-12';
import { FOTO_BAWAAN, adalahTelegram, rapiTautanFoto } from '../lib/dokumentasi.js?v=20261226-12';

// Pemutar YouTube sengaja tidak dimuat: hanya gambar sampul, dan videonya dibuka di YouTube.
const AWAL = 3, TAMBAH = 6;
let batas = AWAL;
const urut = () => [...store.db.video].sort((a, b) => b.tanggal.localeCompare(a.tanggal));
const kartu = (x) => html`<article class="kartu kartu-rapat"><a class="video" href="https://www.youtube.com/watch?v=${x.youtube_id}" target="_blank" rel="noopener noreferrer" aria-label="Putar ${x.judul} di YouTube"><div class="video-gambar"><img src="https://i.ytimg.com/vi/${x.youtube_id}/hqdefault.jpg" alt="" loading="lazy"><span>${ikon('play', 'w-7 h-7')}</span></div></a><div class="p-4"><div class="flex justify-between gap-2"><h3 class="min-w-0 break-words">${x.judul}</h3>${bolehPengumuman() && html`<span class="flex -mr-2 -mt-2"><button class="tombol-ikon" data-act="ubahVideo" data-id="${x.id}" aria-label="Ubah ${x.judul}">${ikon('pencil')}</button><button class="tombol-ikon hapus" data-act="hapusVideo" data-id="${x.id}" aria-label="Hapus ${x.judul}">${ikon('trash-2')}</button></span>`}</div><p class="text-sm text-slate-600">${tgl(x.tanggal)}</p>${x.deskripsi && html`<p class="mt-1.5 text-[15px] break-words">${x.deskripsi}</p>`}</div></article>`;
function video() {
  const d = urut(); if (!d.length) return html`<div class="kartu">${kosong('video', 'Belum ada video', bolehPengumuman() ? 'Tambahkan link YouTube kegiatan warga.' : 'Dokumentasi video kegiatan akan tampil di sini.')}</div>`;
  return html`<div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">${d.slice(0, batas).map(kartu)}</div>${d.length > batas && html`<div class="grid justify-items-center gap-2 mt-4"><p class="text-sm text-slate-600">Menampilkan ${batas} dari ${d.length} video</p><button type="button" class="tombol tombol-garis" id="video-lagi" data-act="lagi">${ikon('chevron-down')}Muat lebih banyak</button></div>`}`;
}
const formVideo = (x) => formulir({ judul: x ? 'Ubah video' : 'Tambah video YouTube', nilai: x ? { ...x, link: `https://youtu.be/${x.youtube_id}` } : { tanggal: hariIni() }, fields: [{ nama: 'judul', label: 'Judul kegiatan', wajib: 1, lebar: 1 }, { nama: 'link', label: 'Link YouTube', wajib: 1, lebar: 1, contoh: 'https://youtu.be/...', bantuan: 'Mendukung youtube.com/watch, youtu.be, dan youtube.com/shorts.' }, { nama: 'tanggal', label: 'Tanggal kegiatan', tipe: 'date', wajib: 1 }, { nama: 'deskripsi', label: 'Deskripsi singkat', tipe: 'textarea', lebar: 1 }],
  simpan: ({ link, ...n }, kode) => { const youtube_id = idYoutube(link); if (!youtube_id) throw new Error('Link YouTube tidak dikenali. Salin link dari tombol Bagikan di YouTube.'); return kerjakan('simpan_video', { p: { ...n, youtube_id, id: x?.id, client_request_id: x ? undefined : kode } }, 'Video tersimpan.'); } });
const cari = (b) => store.db.video.find((x) => x.id === b.dataset.id);

// Tautan foto ada di settings setelah migrasi-dokumentasi.sql dijalankan; sebelum itu tampil nilai bawaannya.
const fotoSiap = () => 'dok_foto_tautan' in store.db.settings;
const logoTelegram = () => html`<svg viewBox="0 0 24 24" class="logo-telegram" aria-hidden="true"><circle cx="12" cy="12" r="11.5" fill="#fff"/><path fill="#229ED9" d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/></svg>`;
function foto() {
  const s = { ...FOTO_BAWAAN, ...store.db.settings };
  return html`${bolehPengumuman() && !fotoSiap() && html`<div class="siaga mb-4"><b>Database belum diperbarui.</b> Jalankan migrasi-dokumentasi.sql di SQL Editor Supabase agar tautan foto bisa diubah.</div>`}
    <section class="kartu foto-galeri">${adalahTelegram(s.dok_foto_tautan) ? logoTelegram() : html`<span class="ikon-galeri">${ikon('images', 'w-9 h-9')}</span>`}<h2>${s.dok_foto_judul}</h2>${s.dok_foto_ket && html`<p>${s.dok_foto_ket}</p>`}<a class="tombol tombol-utama" href="${s.dok_foto_tautan}" target="_blank" rel="noopener noreferrer">${ikon('images')}Lihat Semua Foto</a></section>`;
}
const formFoto = () => formulir({ judul: 'Ubah tautan foto', nilai: store.db.settings, fields: [
  { nama: 'dok_foto_tautan', label: 'Tautan foto', wajib: 1, lebar: 1, contoh: 'https://t.me/namachannel', bantuan: 'Telegram, Google Photos, Google Drive, Instagram, atau lainnya. Pastikan bisa dibuka tanpa izin khusus.' },
  { nama: 'dok_foto_judul', label: 'Judul', wajib: 1, lebar: 1 }, { nama: 'dok_foto_ket', label: 'Keterangan singkat (opsional)', tipe: 'textarea', lebar: 1 }],
  simpan: (n) => kerjakan('simpan_dokumentasi_foto', { p: { ...n, dok_foto_tautan: rapiTautanFoto(n.dok_foto_tautan) } }, 'Dokumentasi foto tersimpan.') });

export default {
  render(sub) {
    sub = sub === 'foto' ? 'foto' : 'video';
    const aksi = bolehPengumuman() && (sub === 'video' ? html`<button class="tombol tombol-utama" data-act="tambahVideo">${ikon('plus')}Tambah video</button>` : fotoSiap() && html`<button class="tombol tombol-garis" data-act="ubahFoto">${ikon('pencil')}Ubah Tautan</button>`);
    return html`${kepala('Dokumentasi', 'Video dan foto kegiatan warga Blok C.', aksi)}${subTab('dokumentasi', sub, [['video', 'Video'], ['foto', 'Foto']])}${sub === 'foto' ? foto() : video()}`;
  },
  aksi: {
    lagi() { const n = batas; batas += TAMBAH; app.gambar(); document.querySelectorAll('#utama .video')[n]?.focus({ preventScroll: true }); },
    tambahVideo: () => formVideo(), ubahVideo: (b) => formVideo(cari(b)), ubahFoto: formFoto,
    async hapusVideo(b) { const x = cari(b); if (await konfirmasi(`Hapus "${x.judul}"?`, 'Data yang dihapus tidak bisa dikembalikan.', { ya: 'Hapus', bahaya: true })) await kerjakan('hapus_video', { p_id: x.id }, 'Berhasil dihapus.'); },
  },
};
