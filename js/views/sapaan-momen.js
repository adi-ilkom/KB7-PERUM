// Kartu Sapaan & Pengumuman Momen di Pengaturan. Hanya Master Admin; server memeriksa ulang di simpan_sapaan_momen.
import { html } from '../lib/util.js?v=20261231-12';
import { store, adalahAdmin } from '../data/store.js?v=20261231-12';
import { app, kerjakan } from '../lib/app.js?v=20261231-12';
import { MAKS_SAPAAN, rapiSapaan, kotakSapaan } from '../lib/sapaan.js?v=20261231-12';

const siap = () => !store.backend.online || store.db.settings.sapaan_aktif !== undefined;
/** Patokan tombol Simpan: nilai terakhir dari server. */
const tersimpan = () => ({ aktif: store.db.settings.sapaan_aktif === true, teks: store.db.settings.sapaan_teks || '' });
let draf = null;   // isian yang belum disimpan
let menyimpan = false;
const isian = () => draf || tersimpan();
function catat(d) { const s = tersimpan(); draf = d.aktif === s.aktif && d.teks === s.teks ? null : d; }
/** Spasi di ujung tidak dihitung sebagai perubahan, karena dibuang saat disimpan. */
const berubah = () => { const s = tersimpan(); return !!draf && (draf.aktif !== s.aktif || rapiSapaan(draf.teks) !== rapiSapaan(s.teks)); };
const kosongAktif = (d) => d.aktif && !rapiSapaan(d.teks);
const bisaSimpan = () => siap() && !menyimpan && berubah() && !kosongAktif(isian());
const labelSimpan = () => menyimpan ? 'Menyimpan...' : 'Simpan Sapaan';
export const sapaanBelumSimpan = () => berubah();
/** Meninggalkan Pengaturan membatalkan isian yang belum disimpan, sama seperti pratinjau tema. */
export const lepasSapaan = () => { draf = null; };

const jumlah = (t) => `${t.length} / ${MAKS_SAPAAN} karakter`;
const keadaan = ({ aktif }) => aktif ? (berubah() ? 'Tampil di Halaman Masuk dan Beranda setelah disimpan.' : 'Sedang tampil di Halaman Masuk dan Beranda.')
  : `Sakelar nonaktif: sapaan tidak tampil di Layar Utama maupun Beranda${tersimpan().aktif ? ' setelah disimpan' : ''}.`;
export function kartuSapaan() {
  if (!adalahAdmin()) return '';
  if (draf) catat(draf);
  const d = isian();
  return html`<section class="kartu lg:col-span-2" id="kartu-sapaan"><h2>Sapaan &amp; Pengumuman Momen</h2><p class="text-[15px] text-slate-600 mt-1">Satu kalimat yang Anda tulis sendiri, misalnya ucapan hari raya. Terlihat juga oleh orang yang belum masuk, jadi jangan menulis data pribadi.</p>
    ${!siap() && html`<div class="siaga mt-3"><b>Database belum diperbarui.</b> Sapaan bisa dicoba di pratinjau, tetapi belum bisa disimpan sebelum <span class="break-all">migrasi-sapaan-momen.sql</span> dijalankan di SQL Editor Supabase.</div>`}
    <form class="form-sapaan" data-kirim="simpanSapaan" novalidate><div class="grid gap-4 content-start min-w-0">
      <label class="kolom cek"><input type="checkbox" class="sakelar" role="switch" id="sapaan-aktif" data-ubah="sapaan" ${d.aktif && html`checked`}><span>Aktifkan Sapaan di Layar Utama &amp; Beranda</span></label>
      <div class="kolom"><label for="sapaan-teks">Teks sapaan</label><textarea id="sapaan-teks" class="isian" rows="2" maxlength="70" data-ketik="sapaan" aria-describedby="sapaan-jumlah" placeholder="Tulis sapaan di sini" ${!d.aktif && html`disabled`}>${d.teks}</textarea><p class="bantuan" id="sapaan-jumlah">${jumlah(d.teks)}</p></div>
      <p class="bantuan !mt-0" id="sapaan-petunjuk" role="status" ${!kosongAktif(d) && html`hidden`}>Isi teks sapaan dulu, atau matikan sakelar.</p></div>
      <div class="min-w-0"><p class="judul-kolom">Pratinjau langsung</p><div id="sapaan-kotak" ${!d.aktif && html`hidden`}>${kotakSapaan('coba')}</div><p class="bantuan" id="sapaan-keadaan">${keadaan(d)}</p></div>
      <button type="submit" id="sapaan-simpan" class="tombol tombol-utama justify-self-start" ${!bisaSimpan() && html`disabled`}>${labelSimpan()}</button></form></section>`;
}
const el = (id) => document.getElementById('sapaan-' + id);
/** Teks pratinjau dipasang lewat textContent. Dipanggil setiap selesai menggambar dan setiap ketikan. */
export function segarkanPratinjau() {
  const p = document.querySelector('[data-sapaan=coba]'); if (!p) return; const d = isian(), teks = rapiSapaan(d.teks);
  p.textContent = teks || 'Teks sapaan tampil di sini'; p.parentElement.classList.toggle('redup', !teks);
  el('jumlah').textContent = jumlah(d.teks); el('keadaan').textContent = keadaan(d);
  el('teks').disabled = !d.aktif; el('kotak').hidden = !d.aktif; el('petunjuk').hidden = !kosongAktif(d);
  el('simpan').disabled = !bisaSimpan(); el('simpan').textContent = labelSimpan();
}
export const ubahSapaan = {
  sapaan(_, e) {
    if (e === el('teks')) {
      // Baris baru dan spasi ganda dirapikan selagi mengetik; letak kursor dijaga. Satu spasi di ujung dibiarkan sampai disimpan.
      const rapi = (t) => t.replace(/\s+/g, ' ').replace(/^ /, ''), baru = rapi(e.value).slice(0, MAKS_SAPAAN);
      if (baru !== e.value) { const k = Math.min(rapi(e.value.slice(0, e.selectionStart)).length, baru.length); e.value = baru; e.setSelectionRange(k, k); }
    }
    catat({ aktif: el('aktif').checked, teks: el('teks').value }); segarkanPratinjau();
  },
};
/** Menunggu sibuk() di main.js selesai, karena sibuk() selalu menyalakan lagi tombolnya. */
const segarkanNanti = () => { setTimeout(segarkanPratinjau); };
export const aksiSapaan = {
  async simpanSapaan() {
    const d = { aktif: el('aktif').checked, teks: rapiSapaan(el('teks').value) };
    catat(d); if (menyimpan || !berubah() || kosongAktif(d)) return segarkanNanti();
    const lama = store.db; menyimpan = true; segarkanPratinjau();
    try {
      await kerjakan('simpan_sapaan_momen', { p_aktif: d.aktif, p_teks: d.teks }, d.aktif ? 'Sapaan tersimpan dan tampil di Halaman Masuk serta Beranda.' : 'Sapaan tersimpan dalam keadaan nonaktif.');
      // Sudah tersimpan tetapi data terbaru gagal dimuat (koneksi putus): patokannya tetap mengikuti yang tersimpan.
      if (store.db === lama) { Object.assign(store.db.settings, { sapaan_aktif: d.aktif, sapaan_teks: d.teks }); if (draf) catat(draf); }
    } finally { menyimpan = false; segarkanNanti(); }
  },
};
