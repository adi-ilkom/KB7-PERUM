// Panel daftar warga saat kotak Lunas, Menunggak, atau Belum bayar di Beranda diketuk. Terbuka untuk semua peran, tanpa No. HP.
import { html, ikon, rp, namaBulan, labelAlamat } from '../lib/util.js?v=20261230-12';
import { dialog, kosong } from '../lib/ui.js?v=20261230-12';
import { store, hariIni } from '../data/store.js?v=20261230-12';
import { bulanKini } from '../lib/app.js?v=20261230-12';
import { daftarStatusIpl, STATUS_IPL } from '../lib/logic.js?v=20261230-12';
import { pdfStatusIpl } from '../lib/pdf.js?v=20261230-12';

export function bukaDaftarIpl(jenis) {
  const b = bulanKini(), d = daftarStatusIpl(store.db, jenis, b, hariIni()), total = d.reduce((a, x) => a + x.nominal, 0);
  return dialog({ judul: `${STATUS_IPL[jenis]} IPL ${namaBulan(b)}`,
    isi: d.length ? html`<p class="catatan mb-3"><b class="text-navy">${d.length} rumah</b>${total > 0 && html`, belum terbayar <b class="text-navy angka">${rp(total)}</b>`}</p><ol class="daftar-ipl">${d.map((x) => html`<li><span class="angka">${x.no}</span><div><b>${labelAlamat(x.no_rumah)}</b><p>${x.nama}</p><p class="ket-ipl ket-${jenis}">${x.ket}</p></div></li>`)}</ol>` : kosong('users', 'Tidak ada warga pada daftar ini'),
    kaki: html`<button type="button" class="tombol tombol-garis" data-tutup>Tutup</button>${d.length > 0 && html`<button type="button" class="tombol tombol-utama" data-act="pdf">${ikon('file-down')}Unduh PDF</button>`}`,
    aksi: { pdf: () => pdfStatusIpl(store.db, jenis, b, hariIni()) } });
}
