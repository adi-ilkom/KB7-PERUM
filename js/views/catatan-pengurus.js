// Catatan Pengurus: pengingat internal. Diambil lewat RPC sendiri saat halamannya dibuka, hanya disimpan di memori, dan tidak pernah
// ikut data portal yang juga dikirim ke warga. Hak aksesnya diperiksa ulang server (get_, simpan_, tandai_, hapus_catatan_pengurus).
import { html, ikon, tgl, namaBulan, bulanDari, hariIniWIB, pukulWIB } from '../lib/util.js?v=20261231-12';
import { kepala, kosong, formulir, konfirmasi, pilih, toast } from '../lib/ui.js?v=20261231-12';
import { store, rpc, hariIni, adalahAdmin, bolehCatatan } from '../data/store.js?v=20261231-12';
import { app } from '../lib/app.js?v=20261231-12';

const bersih = () => ({ sumber: store.backend, untuk: null, daftar: null, galat: '', takAda: false, memuat: false });
let v = { sumber: null }, saring = { bulan: '', status: '' };

async function muat() {
  if (!bolehCatatan()) return;
  const ini = v = { ...(v.sumber === store.backend ? v : bersih()), untuk: store.db, memuat: true };
  try { const d = await rpc('get_catatan_pengurus'); Object.assign(ini, { daftar: d, galat: '', takAda: false }); } catch (e) { if (e.takAda) ini.takAda = true; else ini.galat = e.message; }
  ini.memuat = false; if (v === ini) app.gambar();
}
/** Hanya daftar ini yang dimuat ulang; data portal lain tidak berubah oleh catatan. */
async function kirim(nama, args, pesan) {
  try { await rpc(nama, args); } catch (e) {
    if (!e.takPasti) throw e;
    throw new Error(args.p?.client_request_id && store.db?.settings.anti_dobel === true
      ? 'Jawaban server tidak sampai. Periksa koneksi, lalu tekan Simpan lagi. Kiriman yang sama tidak akan tercatat dua kali.'
      : 'Jawaban server tidak sampai, jadi perubahannya mungkin sudah tersimpan. Muat ulang halaman dan periksa daftarnya dulu.');
  }
  await muat(); toast(pesan);
}

const waktu = (w) => { const d = new Date(w); return `${tgl(hariIniWIB(d))} • ${pukulWIB(d).slice(0, 5).replace(':', '.')} WIB`; };
const olehNama = (n) => n && ` oleh ${n}`;
const bolehUbah = (c) => c.milik_saya || adalahAdmin();
const cari = (b) => v.daftar.find((c) => c.id === b.dataset.id);

const kartu = (c) => html`<article class="kartu kartu-catatan ${c.selesai && 'selesai'}"><div class="flex flex-wrap gap-2"><span class="cap ${c.selesai ? 'cap-hijau' : 'cap-emas'}">${ikon(c.selesai ? 'circle-check' : 'clock', 'w-4 h-4')}${c.selesai ? 'Selesai' : 'Belum Selesai'}</span><span class="cap cap-navy">${namaBulan(c.bulan)}</span></div>
  <h2>${c.judul}</h2><p class="isi-catatan">${c.isi}</p>
  <div class="jejak-catatan"><p>Dibuat oleh <b>${c.pembuat_jabatan}${c.pembuat_nama && ` — ${c.pembuat_nama}`}</b></p><p>${waktu(c.dibuat_pada)}</p>${c.diubah_pada && html`<p>Diubah ${waktu(c.diubah_pada)}${olehNama(c.diubah_nama)}</p>`}${c.selesai_pada && html`<p>Diselesaikan ${waktu(c.selesai_pada)}${olehNama(c.selesai_nama)}</p>`}</div>
  ${bolehUbah(c) && html`<div class="aksi-catatan"><button type="button" class="tombol tombol-garis tombol-kecil" data-act="tandai" data-id="${c.id}">${ikon(c.selesai ? 'rotate-ccw' : 'check', 'w-4 h-4')}${c.selesai ? 'Tandai Belum Selesai' : 'Tandai Selesai'}</button><button type="button" class="tombol tombol-garis tombol-kecil" data-act="ubahCatatan" data-id="${c.id}" aria-label="Edit ${c.judul}">${ikon('pencil', 'w-4 h-4')}Edit</button>${adalahAdmin() && html`<button type="button" class="tombol-ikon hapus" data-act="hapusCatatan" data-id="${c.id}" aria-label="Hapus ${c.judul}">${ikon('trash-2')}</button>`}</div>`}</article>`;

function isi() {
  if (v.takAda) return html`<div class="siaga"><b>Database belum diperbarui.</b> Jalankan <span class="break-all">migrasi-catatan-pengurus.sql</span> di SQL Editor Supabase, lalu tekan Coba lagi.<br><button type="button" class="tombol tombol-garis mt-3" data-act="muatCatatan">Coba lagi</button></div>`;
  if (v.galat) return html`<div class="kartu">${kosong('circle-alert', 'Catatan gagal dimuat', v.galat, html`<button type="button" class="tombol tombol-garis mt-3" data-act="muatCatatan">Coba lagi</button>`)}</div>`;
  if (v.sumber !== store.backend || !v.daftar) return html`<div class="kartu">${kosong('notebook-pen', 'Memuat catatan…')}</div>`;
  const semua = v.daftar, bulan = [...new Set([...semua.map((c) => c.bulan), saring.bulan])].filter(Boolean).sort().reverse(), sebulan = semua.filter((c) => c.bulan === saring.bulan);
  const d = semua.filter((c) => (!saring.bulan || c.bulan === saring.bulan) && (!saring.status || c.selesai === (saring.status === 'selesai')));
  if (!semua.length) return html`<div class="kartu">${kosong('notebook-pen', 'Belum ada catatan', 'Tekan Tambah Catatan untuk menulis pengingat pertama.')}</div>`;
  return html`<div class="saringan">${pilih('saring-bulan', 'bulan', saring.bulan, [['', 'Semua Bulan'], ...bulan.map((b) => [b, namaBulan(b)])], 'Saring bulan')}${pilih('saring-status', 'status', saring.status, [['', 'Semua Status'], ['belum', 'Belum Selesai'], ['selesai', 'Selesai']], 'Saring status')}
      ${adalahAdmin() && sebulan.length > 0 && html`<button type="button" class="tombol tombol-garis tombol-hapus-bulan" data-act="hapusBulan">${ikon('trash-2', 'w-4 h-4')}Hapus semua catatan ${namaBulan(saring.bulan)}</button>`}</div>
    ${d.length ? html`<div class="daftar-catatan">${d.map(kartu)}</div>` : html`<div class="kartu">${kosong('notebook-pen', 'Tidak ada catatan', 'Belum ada catatan yang cocok dengan pilihan ini.')}</div>`}`;
}
const form = (c) => formulir({ judul: c ? 'Edit Catatan' : 'Tambah Catatan', nilai: c || { bulan: bulanDari(hariIni()) },
  fields: [{ nama: 'judul', label: 'Judul singkat', wajib: 1, lebar: 1 }, { nama: 'isi', label: 'Isi catatan', tipe: 'textarea', wajib: 1, lebar: 1 }, { nama: 'bulan', label: 'Bulan catatan', tipe: 'month', wajib: 1, lebar: 1 }],
  async simpan(n, kode) {
    if (n.judul.length > 100) throw new Error('Judul maksimal 100 huruf.'); if (n.isi.length > 2000) throw new Error(`Isi catatan maksimal 2.000 huruf. Sekarang ${n.isi.length.toLocaleString('id-ID')} huruf.`);
    await kirim('simpan_catatan_pengurus', { p: { ...n, id: c?.id, client_request_id: c ? undefined : kode } }, c ? 'Perubahan catatan tersimpan.' : 'Catatan tersimpan.');
  } });

export default {
  render: () => html`${kepala('Catatan Pengurus', 'Pengingat internal. Tidak memengaruhi saldo kas, laporan, atau tagihan.', !v.takAda && html`<button type="button" class="tombol tombol-utama" data-act="tambahCatatan">${ikon('plus')}Tambah Catatan</button>`)}
    <p class="info-khusus">${ikon('lock', 'w-4 h-4')}<span>Hanya dapat dilihat oleh pengurus</span></p>${isi()}`,
  setelah() { if (v.sumber !== store.backend || (v.untuk !== store.db && !v.memuat)) muat(); },
  ubah: { bulan(x) { saring.bulan = x; app.gambar(); }, status(x) { saring.status = x; app.gambar(); } },
  aksi: {
    muatCatatan: muat, tambahCatatan: () => form(), ubahCatatan: (b) => form(cari(b)),
    tandai: (b) => { const c = cari(b); return kirim('tandai_catatan_pengurus', { p_id: c.id, p_selesai: !c.selesai }, c.selesai ? 'Ditandai Belum Selesai.' : 'Ditandai Selesai.'); },
    async hapusCatatan(b) { const c = cari(b); if (await konfirmasi(`Hapus "${c.judul}"?`, 'Catatan dihapus permanen dan tidak bisa dikembalikan.', { ya: 'Hapus', bahaya: true })) await kirim('hapus_catatan_pengurus', { p_id: c.id }, 'Catatan dihapus.'); },
    async hapusBulan() {
      const bulan = saring.bulan, d = v.daftar.filter((c) => c.bulan === bulan), belum = d.filter((c) => !c.selesai).length;
      if (!await konfirmasi(`Hapus semua catatan ${namaBulan(bulan)}?`, `${d.length} catatan akan dihapus permanen: ${belum} Belum Selesai dan ${d.length - belum} Selesai. Filter status tidak berpengaruh. Catatan bulan lain tetap ada.`, { ya: `Hapus ${d.length} catatan`, bahaya: true })) return;
      await kirim('hapus_catatan_pengurus_bulan', { p_bulan: bulan, p_jumlah: d.length }, `Semua catatan ${namaBulan(bulan)} dihapus.`); saring.bulan = ''; app.gambar();
    },
  },
};
