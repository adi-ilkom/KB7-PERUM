import { html, ikon } from '../lib/util.js?v=20261230-15';
import { kepala, subTab } from '../lib/ui.js?v=20261230-15';
import { app } from '../lib/app.js?v=20261230-15';

// Peta adalah halaman mandiri di peta/ dan baru dimuat saat menu ini dibuka. Id tiap bingkai berbeda, jadi pindah tab atau halaman
// membuang bingkai lama beserta animasinya, sedangkan gambar ulang biasa mempertahankannya (lib/tambal.js).
const TAB = [['3d', 'Versi 3D'], ['4d', 'Versi 4D']];
const versi = document.querySelector('meta[name=versi]')?.content || '';
const akar = document.documentElement;
let penuh = false;

// Layar penuh memakai CSS supaya berlaku juga di iPhone. Bila browser mendukung, bilah alamatnya ikut disembunyikan.
function aturPenuh(v) {
  penuh = v;
  if (v) akar.requestFullscreen?.()?.catch(() => {}); else if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
}
const tutup = () => { if (penuh) { aturPenuh(false); app.gambar(); } };
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) tutup(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') tutup(); });
addEventListener('hashchange', () => { if (penuh && !/^#\/?peta(\/|$)/.test(location.hash)) aturPenuh(false); });

export default {
  render(sub) {
    sub = sub === '4d' ? '4d' : '3d';
    // Tombolnya sejajar judul. Selama layar penuh judul tertutup, jadi tombol penutupnya pindah ke baris pilihan versi.
    const tombol = html`<button type="button" class="tombol tombol-garis tombol-kecil" id="tombol-penuh" data-act="penuh" ${penuh && html`aria-label="Tutup Layar Penuh"`}>${ikon(penuh ? 'minimize' : 'maximize')}${penuh ? html`<span>Tutup<span class="peta-lebar"> Layar Penuh</span></span>` : 'Layar Penuh'}</button>`;
    return html`${kepala('Peta', 'Denah Blok C1–C7 dan B5.', !penuh && tombol)}<section class="peta ${penuh && 'peta-penuh'}" aria-label="Peta ${sub.toUpperCase()}"><div class="peta-atas">${subTab('peta', sub, TAB)}${penuh && tombol}</div><iframe id="peta-${sub}" src="peta/peta-${sub}.html?v=${versi}" title="Peta ${sub.toUpperCase()} Blok C"></iframe></section>`;
  },
  aksi: { penuh() { aturPenuh(!penuh); app.gambar(); } },
  belumSimpan: () => penuh,   // pembaruan otomatis menunggu sampai layar penuh ditutup
};
