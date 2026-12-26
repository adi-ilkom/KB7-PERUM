// Kartu Tema Warna Portal di Pengaturan. Hanya Master Admin; server memeriksa ulang di simpan_tema_warna.
import { html, ikon } from '../lib/util.js?v=20261226-12';
import { store, adalahAdmin } from '../data/store.js?v=20261226-12';
import { app, kerjakan } from '../lib/app.js?v=20261226-12';
import { TEMA_WARNA, namaTema, temaDicoba, temaResmi, cobaTema } from '../lib/tema.js?v=20261226-12';

const siap = () => !store.backend.online || !!store.db.settings.tema_warna;
const contoh = ([a, b, c, d, e, f]) => html`<span class="contoh-tema" aria-hidden="true"><span style="--a:${a};--b:${b};--c:${c}"><i></i><i></i></span><span style="--a:${d};--b:${e};--c:${f}"><i></i><i></i></span></span>`;
export function kartuTema() {
  if (!adalahAdmin()) return '';
  const dicoba = temaDicoba(), tampil = dicoba || temaResmi();
  return html`<section class="kartu lg:col-span-2"><h2>Tema Warna Portal</h2><p class="text-[15px] text-slate-600 mt-1">Berlaku untuk semua warga dan pengurus. Mode Terang atau Gelap tetap dipilih sendiri di perangkat masing-masing. Ketuk satu tema untuk mencobanya di layar ini saja.</p>
    ${!siap() && html`<div class="siaga mt-3"><b>Database belum diperbarui.</b> Tema bisa dicoba, tetapi belum bisa diterapkan sebelum <span class="break-all">migrasi-tema-warna.sql</span> dijalankan di SQL Editor Supabase.</div>`}
    <div class="pilih-tema" role="group" aria-label="Pilihan tema warna">${TEMA_WARNA.map((t) => html`<button type="button" class="kartu-tema" data-act="cobaTema" data-k="${t.kode}" aria-pressed="${String(t.kode === tampil)}">${contoh(t.contoh)}<span><b>${t.nama}</b><small>${t.ket}</small>${t.kode === 'biru' && html`<span class="cap cap-navy">${ikon('star', 'w-3.5 h-3.5')}Rekomendasi</span>`}${t.kode === temaResmi() && html`<span class="cap cap-hijau">${ikon('check', 'w-3.5 h-3.5')}Aktif</span>`}${t.kode === dicoba && html`<span class="cap">${ikon('eye', 'w-3.5 h-3.5')}Pratinjau</span>`}</span></button>`)}</div>
    ${dicoba && html`<div class="bar-tema" role="status"><p><b>Pratinjau ${namaTema(dicoba)}.</b> Hanya terlihat di layar ini<span> dan batal sendiri bila Anda membuka halaman lain</span>.</p><button type="button" class="tombol tombol-garis" data-act="batalTema">Batal Pratinjau</button>${siap() && html`<button type="button" class="tombol tombol-utama" data-act="terapkanTema">${ikon('check')}Terapkan untuk Semua Warga</button>`}</div>`}</section>`;
}
export const aksiTema = {
  cobaTema(b) { cobaTema(b.dataset.k); app.gambar(); },
  batalTema() { cobaTema(null); app.gambar(); },
  terapkanTema: () => { const k = temaDicoba(); return kerjakan('simpan_tema_warna', { p_tema: k }, `Tema ${namaTema(k)} diterapkan untuk semua warga.`); },
};
