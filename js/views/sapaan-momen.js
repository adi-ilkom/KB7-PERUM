// Kartu Sapaan & Pengumuman Momen di Pengaturan. Hanya Master Admin; server memeriksa ulang di simpan_sapaan_momen.
import { html, ikon } from '../lib/util.js?v=20261227-24';
import { store, adalahAdmin } from '../data/store.js?v=20261227-24';
import { app, kerjakan } from '../lib/app.js?v=20261227-24';
import { MAKS_SAPAAN, rapiSapaan, kotakSapaan } from '../lib/sapaan.js?v=20261227-24';

const siap = () => !store.backend.online || store.db.settings.sapaan_aktif !== undefined;
const tersimpan = () => ({ aktif: store.db.settings.sapaan_aktif === true, teks: store.db.settings.sapaan_teks || '' });
let draf = null;   // isian yang belum disimpan
const isian = () => draf || tersimpan();
function catat(d) { const s = tersimpan(); draf = d.aktif === s.aktif && d.teks === s.teks ? null : d; }
export const sapaanBelumSimpan = () => !!draf;
/** Meninggalkan Pengaturan membatalkan isian yang belum disimpan, sama seperti pratinjau tema. */
export const lepasSapaan = () => { draf = null; };

const jumlah = (t) => `${t.length} / ${MAKS_SAPAAN} karakter`;
const keadaan = ({ aktif }) => aktif ? (draf ? 'Tampil di Halaman Masuk dan Beranda setelah disimpan.' : 'Sedang tampil di Halaman Masuk dan Beranda.') : 'Sakelar nonaktif: tidak tampil di mana pun.';
export function kartuSapaan() {
  if (!adalahAdmin()) return '';
  if (draf) catat(draf);
  const d = isian();
  return html`<section class="kartu lg:col-span-2" id="kartu-sapaan"><h2>Sapaan &amp; Pengumuman Momen</h2><p class="text-[15px] text-slate-600 mt-1">Satu kalimat yang Anda tulis sendiri, misalnya ucapan hari raya. Terlihat juga oleh orang yang belum masuk, jadi jangan menulis data pribadi.</p>
    ${!siap() && html`<div class="siaga mt-3"><b>Database belum diperbarui.</b> Sapaan bisa dicoba di pratinjau, tetapi belum bisa disimpan sebelum <span class="break-all">migrasi-sapaan-momen.sql</span> dijalankan di SQL Editor Supabase.</div>`}
    <form class="form-sapaan" data-kirim="simpanSapaan" novalidate><div class="grid gap-4 content-start min-w-0">
      <label class="kolom cek"><input type="checkbox" class="sakelar" role="switch" id="sapaan-aktif" data-ubah="sapaan" ${d.aktif && html`checked`}><span>Aktifkan Sapaan di Layar Utama &amp; Beranda</span></label>
      <div class="kolom"><label for="sapaan-teks">Teks sapaan</label><textarea id="sapaan-teks" class="isian" rows="2" maxlength="70" data-ketik="sapaan" aria-describedby="sapaan-jumlah" placeholder="Tulis sapaan di sini">${d.teks}</textarea><p class="bantuan" id="sapaan-jumlah">${jumlah(d.teks)}</p></div>
      <p class="galat !mt-0" id="sapaan-galat" role="alert" hidden></p></div>
      <div class="min-w-0"><p class="judul-kolom">Pratinjau langsung</p>${kotakSapaan('coba')}<p class="bantuan" id="sapaan-keadaan">${keadaan(d)}</p></div>
      <button type="submit" class="tombol tombol-utama justify-self-start" ${!siap() && html`disabled`}>${ikon('check')}Simpan Sapaan</button></form></section>`;
}
const el = (id) => document.getElementById('sapaan-' + id);
/** Teks pratinjau dipasang lewat textContent. Dipanggil setiap selesai menggambar dan setiap ketikan. */
export function segarkanPratinjau() {
  const p = document.querySelector('[data-sapaan=coba]'); if (!p) return; const d = isian(), teks = rapiSapaan(d.teks);
  p.textContent = teks || 'Teks sapaan tampil di sini'; p.parentElement.classList.toggle('redup', !teks);
  el('jumlah').textContent = jumlah(d.teks); el('keadaan').textContent = keadaan(d);
}
export const ubahSapaan = {
  sapaan(_, e) {
    if (e === el('teks')) {
      // Baris baru dan spasi ganda dirapikan selagi mengetik; letak kursor dijaga. Satu spasi di ujung dibiarkan sampai disimpan.
      const rapi = (t) => t.replace(/\s+/g, ' ').replace(/^ /, ''), baru = rapi(e.value).slice(0, MAKS_SAPAAN);
      if (baru !== e.value) { const k = Math.min(rapi(e.value.slice(0, e.selectionStart)).length, baru.length); e.value = baru; e.setSelectionRange(k, k); }
    }
    catat({ aktif: el('aktif').checked, teks: el('teks').value }); el('galat').hidden = true; segarkanPratinjau();
  },
};
export const aksiSapaan = {
  async simpanSapaan() {
    const d = { aktif: el('aktif').checked, teks: rapiSapaan(el('teks').value) };
    if (d.aktif && !d.teks) {
      const g = el('galat'); g.textContent = 'Teks sapaan masih kosong. Isi dulu teksnya, atau matikan sakelar.'; g.hidden = false; el('teks').focus(); return;
    }
    catat(d);
    await kerjakan('simpan_sapaan_momen', { p_aktif: d.aktif, p_teks: d.teks }, d.aktif ? 'Sapaan tersimpan dan tampil di Halaman Masuk serta Beranda.' : 'Sapaan tersimpan dalam keadaan nonaktif.');
  },
};
