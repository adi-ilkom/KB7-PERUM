// Kredit pengembang dan jendela "Tentang Sistem".
import { html, ikon } from './util.js?v=20261225-13';
import { dialog } from './ui.js?v=20261225-13';

const SITUS = 'https://adiputra.org';
const WA = 'https://wa.me/6285200000054?text=Halo%20Adiputra%20Digital%20Studio%2C%20saya%20melihat%20portal%20Blok%20C%20dan%20ingin%20bertanya%20tentang%20pembuatan%20website%2Faplikasi.';
// Lucide tidak menyediakan logo merek, jadi logo WhatsApp disisipkan langsung.
const IKON_WA = html`<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>`;
const luar = (url, isi, kelas) => html`<a href="${url}" class="${kelas}" target="_blank" rel="noopener noreferrer">${isi}</a>`;

export const kredit = () => html`<span>Dikembangkan dan dibuat oleh ${luar(SITUS, 'Adiputra Digital Studio', 'tautan')}</span>`;
export const tautanTentang = () => html`<button type="button" class="tautan" data-act="tentang">Tentang Sistem</button>`;
/** Identitas resmi, hanya tampil saat halaman dicetak (@media print). */
export const kopCetak = () => html`<div class="kop-cetak"><img src="assets/logo-blok-c.png" alt="" width="64" height="64"><div><b>Perumahan Kutabumi 7 Astina Blok C</b><p>RT 002/RW 016, Kelurahan Sukatani, Kecamatan Rajeg, Kabupaten Tangerang, Provinsi Banten 15540</p></div></div>`;
export const kakiCetak = () => html`<div class="kaki-cetak"><b>Perumahan Kutabumi 7 Astina Blok C, RT 002/RW 016</b><p>Dicetak dari blokc.adiputra.org • Dikembangkan dan dibuat oleh Adiputra Digital Studio (adiputra.org)</p></div>`;
export const bukaTentang = () => dialog({ judul: 'Tentang Sistem', lebar: 'dialog-tentang', isi: html`<div class="grid gap-4">
  <p class="font-bold text-navy text-[17px] leading-snug">Portal Transparansi Perumahan Kutabumi 7 Astina Blok C</p>
  <p>Portal ini dikembangkan dan dibuat oleh <b>Adiputra Digital Studio</b> serta dikontribusikan secara cuma-cuma untuk warga Perumahan Kutabumi 7 Astina Blok C demi mendukung transparansi kas, pencatatan iuran, dan koordinasi jadwal ronda.</p>
  <div class="catatan">Membutuhkan sistem digital serupa untuk usaha atau pekerjaan Anda? <b>Adiputra Digital Studio</b> melayani pembuatan website usaha, sistem kasir &amp; operasional UMKM, hingga aplikasi custom sesuai kebutuhan.</div>
  <div class="grid gap-2.5 sm:grid-cols-2">${luar(SITUS, html`${ikon('globe')}Kunjungi adiputra.org`, 'tombol tombol-utama')}${luar(WA, html`${IKON_WA}Hubungi via WhatsApp`, 'tombol tombol-hijau')}</div></div>` });
