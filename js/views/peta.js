import { html, ikon, kunciRumah } from '../lib/util.js?v=20261231-12';
import { kepala, subTab } from '../lib/ui.js?v=20261231-12';
import { app } from '../lib/app.js?v=20261231-12';
import { store } from '../data/store.js?v=20261231-12';

// Peta adalah halaman mandiri di peta/ dan baru dimuat saat menu ini dibuka. Id tiap bingkai berbeda, jadi pindah tab atau halaman
// membuang bingkai lama beserta animasinya, sedangkan gambar ulang biasa mempertahankannya (lib/tambal.js).
const TAB = [['4d', 'Peta 4D'], ['3d', 'Denah']];   // yang pertama terbuka otomatis; kodenya tetap supaya tautan lama berlaku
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

/**
 * Dipanggil peta/peta-4d.html saat satu kavling diketuk. Berkas peta bisa dibuka siapa saja tanpa PIN, jadi nama tidak pernah ditulis atau
 * dikirim sekaligus ke sana. pasangan = kavling sudut berakhiran A dan kavling utamanya (C1 9A dan 9), satu pemilik; kosong bila tidak ada.
 * Alamat dicocokkan utuh, yang persis lebih dulu. Hanya nama yang dikembalikan: status rumah, ronda, IPL, dan No. HP tidak boleh ikut.
 */
window.namaKavling = (blok, nomor, pasangan) => {
  if (!store.db) return null;
  const cari = (n) => n && store.db.warga.find((w) => w.status === 'Aktif' && w.nama && w.no_rumah && kunciRumah(w.no_rumah) === `${blok}/${n}`);
  const sendiri = cari(nomor), w = sendiri || cari(pasangan);
  return { nama: w ? w.nama : '', sendiri: !!sendiri };
};

export default {
  render(sub) {
    sub = sub === '3d' ? '3d' : '4d'; const nama = sub === '4d' ? 'Peta 4D' : 'Denah';
    // Tombolnya sejajar judul. Selama layar penuh judul tertutup, jadi tombol penutupnya pindah ke baris pilihan versi.
    const tombol = html`<button type="button" class="tombol tombol-garis tombol-kecil" id="tombol-penuh" data-act="penuh" ${penuh && html`aria-label="Tutup Layar Penuh"`}>${ikon(penuh ? 'minimize' : 'maximize')}${penuh ? html`<span>Tutup<span class="peta-lebar"> Layar Penuh</span></span>` : 'Layar Penuh'}</button>`;
    return html`${kepala('Peta', sub === '4d' ? 'Perbesar & ketuk nomor rumah untuk lihat penghuni.' : 'Letak rumah dan jalan, Blok C1–C7 dan B5.', !penuh && tombol)}<section class="peta peta-${sub} ${penuh && 'peta-penuh'}" aria-label="${nama}"><div class="peta-atas">${subTab('peta', sub, TAB)}${penuh && tombol}</div><iframe id="peta-${sub}" src="peta/peta-${sub}.html?v=${versi}" title="${nama} Blok C"></iframe></section>`;
  },
  aksi: { penuh() { aturPenuh(!penuh); app.gambar(); } },
  belumSimpan: () => penuh,   // pembaruan otomatis menunggu sampai layar penuh ditutup
};
