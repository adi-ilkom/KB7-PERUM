// Kartu saldo dan status tagihan, dipakai Beranda dan halaman Keuangan.
import { html, ikon, rp, tglPendek, namaBulan, tambahBulan } from '../lib/util.js?v=20261230-12';
import { store } from '../data/store.js?v=20261230-12';
import { bulanKini } from '../lib/app.js?v=20261230-12';
import { saldo, tagihanBulan, tarifIpl, totalGaji } from '../lib/logic.js?v=20261230-12';

const ketuk = (teks) => html`<span class="ketuk">${teks}${ikon('chevron-right', 'w-5 h-5')}</span>`;
export const uraianIpl = (db, bulan) => { const t = tarifIpl(db, bulan), s = db.settings; return `IPL ${rp(t.total)}/rumah (Sampah ${rp(t.sampah)}, Rukem ${rp(t.rukem)}, operasional & Keamanan ${rp(totalGaji(s))}/bln untuk ${s.jumlah_petugas} petugas).`; };
export function kartuSaldo() {
  const db = store.db, n = saldo(db, 'kas');
  return html`<a href="#/keuangan/kas" class="kartu dana kartu-saldo w-navy"><span class="kartu-kas-judul"><span class="dana-ikon">${ikon('landmark')}</span><h3>Saldo Kas Blok C</h3></span><b class="nilai angka ${n < 0 && '!text-red-700'}">${rp(n)}</b><span class="kartu-kas-ket">${uraianIpl(db, bulanKini())}</span>${ketuk('Ketuk untuk lihat riwayat keluar-masuk')}</a>`;
}
export function kartuTagihan(t) {
  const db = store.db, lalu = tambahBulan(t.bulan, -1), k = t.bayar;
  // Tagihan bulan lalu yang terlewat tetap diingatkan setelah bulannya berganti.
  const telat = t.bulan === bulanKini() && lalu >= db.settings.periode_mulai && db.ringkasan[+lalu.slice(0, 4)] && !tagihanBulan(db, lalu).find((x) => x.jenis === t.jenis).bayar;
  return html`<a href="#/keuangan/${t.slug}" class="kartu kartu-status ${k ? 'lunas' : 'belum'}"><span class="kartu-kas-judul"><span class="dana-ikon">${ikon(t.ikon)}</span><h3>${t.nama}</h3></span><b class="status-besar">${k ? 'Lunas ✓' : 'Belum Dibayar'}</b>
    <span class="kartu-kas-ket">${!k ? `Tagihan ${namaBulan(t.bulan)}` : k.sebelum_pembukuan ? 'Sudah diselesaikan sebelum 10 Januari' : html`<b class="angka">${rp(k.total)}</b>, dibayar ${tglPendek(k.tanggal)}`}</span>${telat && html`<span class="kartu-telat">${namaBulan(lalu)} juga belum dibayar</span>`}${ketuk('Lihat rincian')}</a>`;
}
export const kartuRonda = () => html`<a href="#/keuangan/ronda" class="kartu dana kartu-saldo w-biru"><span class="kartu-kas-judul"><span class="dana-ikon">${ikon('shield')}</span><h3>Kas Ronda</h3></span><b class="nilai angka">${rp(saldo(store.db, 'ronda'))}</b><span class="kartu-kas-ket">Uang kompensasi ronda (dikelola terpisah, bukan uang kas Blok C).</span>${ketuk('Ketuk untuk lihat riwayat Kas Ronda')}</a>`;
