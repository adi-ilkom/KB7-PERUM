import { html, ikon, rp, tgl, tglHari, namaBulan, tglPendek, namaRumah } from '../lib/util.js?v=20261227-20';
import { kepala, konfirmasi } from '../lib/ui.js?v=20261227-20';
import { store, hariIni, bolehKeuangan, bolehAbsensi, absensiBuka } from '../data/store.js?v=20261227-20';
import { app, kerjakan, tanggalInput, bulanKini } from '../lib/app.js?v=20261227-20';
import { KANTONG, saldo, saldoAman, targetSampah, rekapIpl, kewajibanBulan, anggotaPada, rondaAktif, jamRonda } from '../lib/logic.js?v=20261227-20';
import { rondaTerdekat, TANDA_TAHAP, pantauJam } from '../lib/waktu-ronda.js?v=20261227-20';
import { kabarTerdekat } from './tunda-ronda.js?v=20261227-20';
import { jam } from '../lib/jam.js?v=20261227-20';
import { sapaanBeranda } from '../lib/sapaan.js?v=20261227-20';
import { pdfLaporanBulanan } from '../lib/pdf.js?v=20261227-20';

export const kotakSetoran = (db) => {
  const titip = db.lintas.titip; if (!titip.length || !bolehKeuangan() || !rondaAktif(db)) return '';
  const malam = Map.groupBy ? Map.groupBy(titip, (s) => s.tanggal_ronda) : titip.reduce((m, s) => m.set(s.tanggal_ronda, [...(m.get(s.tanggal_ronda) || []), s]), new Map());
  return html`<section class="siaga mb-4"><h2 class="font-bold text-navy flex items-center gap-2">${ikon('bell-ring')}Setoran Kompensasi Ronda Menunggu Konfirmasi</h2><p class="text-[15px] mt-1">${titip.length} setoran, total <b>${rp(titip.reduce((a, s) => a + s.nominal, 0))}</b>, masih dipegang Ketua Ronda. Konfirmasi setelah uangnya Anda terima.</p>
    <div class="grid gap-3 mt-3">${[...malam].map(([t, daftar]) => html`<div class="bg-white rounded-xl border border-[var(--siaga-garis)] p-3"><div class="flex flex-wrap items-center justify-between gap-2"><b>${tgl(t)}, Group ${daftar[0].grup}</b>${daftar.length > 1 && html`<button class="tombol tombol-hijau tombol-kecil" data-act="terima" data-ids="${daftar.map((s) => s.id).join()}">${ikon('check-check')}Terima semua (${rp(daftar.reduce((a, s) => a + s.nominal, 0))})</button>`}</div>
      ${daftar.map((s) => html`<div class="flex items-center justify-between gap-2 mt-2"><span>${s.nama} <span class="text-slate-600">${rp(s.nominal)}</span></span><button class="tombol tombol-garis tombol-kecil" data-act="terima" data-ids="${s.id}">Konfirmasi Terima</button></div>`)}</div>`)}</div></section>`;
};
export async function terimaSetoran(b) {
  const ids = b.dataset.ids.split(','), n = ids.length, total = store.db.lintas.titip.filter((s) => ids.includes(s.id)).reduce((a, s) => a + s.nominal, 0);
  if (!await konfirmasi('Konfirmasi terima setoran?', `${rp(total)} dari ${n} warga akan masuk ke Kas Khusus Ronda per ${tgl(tanggalInput())}.`, { ya: 'Ya, uang sudah diterima' })) return;
  await kerjakan('konfirmasi_setoran', { p_ids: ids, p_tanggal: tanggalInput() }, `${rp(total)} masuk ke Kas Khusus Ronda.`);
}

export default {
  render() {
    const db = store.db, h = hariIni(), b = bulanKini(), s = db.settings, a = saldoAman(db, h), t = targetSampah(db, b, h), r = rekapIpl(db, b, h);
    // Malam ronda yang sedang berjalan atau berikutnya, sama persis dengan tab Jadwal; tidak ada berarti pengurus belum menetapkannya.
    const { tanggal: malam, grup: g, tahap } = rondaTerdekat() || {}, aktif = rondaAktif(db);
    const agenda = db.kegiatan.filter((k) => k.tanggal >= h).sort((x, y) => x.tanggal.localeCompare(y.tanggal)).slice(0, 3);
    const dana = (k) => html`<a href="#/keuangan" class="kartu dana w-${KANTONG[k].warna}"><div class="flex items-center gap-3"><span class="dana-ikon">${ikon(KANTONG[k].ikon)}</span><h3>${KANTONG[k].nama}</h3></div><p class="nilai angka mt-3">${rp(saldo(db, k))}</p></a>`;
    return html`${sapaanBeranda()}${jam('khusus-hp mb-3')}${kepala('Ringkasan Dana Blok C', `Posisi per ${tgl(h)}. Semua angka dihitung langsung dari catatan transaksi.`, html`<button class="tombol tombol-garis" data-act="laporan">${ikon('file-down')}Laporan ${namaBulan(b)}</button>`)}
      ${kabarTerdekat()}
      ${store.db.pin_bawaan ? html`<div class="siaga mb-4 flex flex-wrap items-center gap-3 justify-between"><span><b>PIN Warga masih bawaan (123456).</b> Ganti sebelum portal dibagikan ke warga.</span><a href="#/pengaturan" class="tombol tombol-garis tombol-kecil">Ganti PIN</a></div>` : ''}
      ${kotakSetoran(db)}
      <section class="grid gap-3 lg:grid-cols-3"><div class="kartu dana w-navy lg:col-span-3"><div class="flex items-center gap-3"><span class="dana-ikon">${ikon('landmark')}</span><h3>Kas Murni Blok C</h3></div>
        <div class="grid sm:grid-cols-2 gap-x-8 gap-y-4 mt-3"><div><p class="text-sm font-semibold text-slate-600">Saldo Aman</p><p class="nilai angka !text-[32px] ${a.aman < 0 ? '!text-red-700' : '!text-hijau'}">${rp(a.aman)}</p><p class="text-sm text-slate-600 mt-1">Dana yang benar-benar bebas dipakai.</p></div>
        <div class="sm:border-l sm:border-slate-200 sm:pl-8"><p class="text-sm font-semibold text-slate-600">Saldo Kotor</p><p class="nilai angka">${rp(a.kotor)}</p><p class="text-sm text-slate-600 mt-1">Seluruh uang kas yang ada saat ini.</p></div></div>
        <p class="catatan mt-4">${a.cadangan ? html`<b>${rp(a.cadangan)}</b> disisihkan untuk gaji keamanan ${namaBulan(b)} yang belum dibayarkan, jadi Saldo Aman lebih kecil dari Saldo Kotor.` : h.slice(0, 7) < s.periode_mulai ? `Pembukuan dimulai ${namaBulan(s.periode_mulai)}.` : `Gaji keamanan ${namaBulan(b)} sudah dibayarkan, jadi Saldo Aman sama dengan Saldo Kotor.`}</p></div>
        ${dana('sampah')}${dana('rukem')}${dana('ronda')}</section>
      <section class="grid gap-3 lg:grid-cols-2 mt-3"><div class="kartu"><h2>Target Setoran Sampah Tgl ${s.tgl_jatuh_tempo}</h2><p class="mt-2 mb-2"><b class="text-xl text-navy angka">${rp(t.terkumpul)}</b> <span class="text-slate-600">dari ${rp(t.target)}</span></p>
          <div class="bar" role="progressbar" aria-valuenow="${t.persen}" aria-valuemin="0" aria-valuemax="100" aria-label="Target setoran sampah"><span style="width:${t.persen}%"></span></div><p class="text-[15px] text-slate-600 mt-2">${t.persen}% terkumpul dari ${t.lunas} dari ${t.wajib} rumah, ${namaBulan(b)}. ${t.disetor ? `Sudah disetor ${tglPendek(t.disetor.tanggal)}.` : 'Belum disetor ke petugas sampah.'}</p></div>
        <div class="kartu"><h2>IPL ${namaBulan(b)}</h2><div class="grid grid-cols-3 gap-2 mt-3 text-center">${[['Lunas', r.lunas, 'cap-hijau'], ['Menunggak', r.menunggak, 'cap-merah'], ['Belum bayar', r.belum, '']].map(([l, d, c]) => html`<div class="cap ${c} !block !whitespace-normal py-2"><b class="block text-2xl angka">${d.length}</b>${l}</div>`)}</div><p class="text-[15px] text-slate-600 mt-3">Dari ${r.wajib} rumah wajib IPL. Bayar tanggal ${s.tgl_mulai_bayar}–${s.tgl_jatuh_tempo}. <a href="#/ipl" class="font-semibold text-navy underline underline-offset-4">Lihat matriks IPL</a></p></div>
        <div class="kartu"><div class="flex justify-between gap-2"><h2>Kewajiban Rutin ${namaBulan(b)}</h2>${bolehKeuangan() && html`<a href="#/keuangan/kewajiban" class="font-semibold text-navy underline underline-offset-4 text-[15px]">Bayar</a>`}</div><ul class="mt-3 grid gap-2">${kewajibanBulan(db, b).map((k) => html`<li class="flex items-center justify-between gap-3"><span>${k.nama}<br><span class="text-sm text-slate-600 angka">${rp(k.nominal)}</span></span>${k.bayar ? html`<span class="cap cap-hijau">Lunas ${tglPendek(k.bayar.tanggal)}</span>` : html`<span class="cap cap-emas">Belum dibayar</span>`}</li>`)}</ul></div>
        ${!aktif ? '' : g ? html`<div class="kartu" id="kartu-ronda"><div class="flex flex-wrap items-center gap-2"><h2>Ronda Terdekat: Group ${g}</h2>${TANDA_TAHAP[tahap]}</div><p class="text-[15px] text-slate-600 mt-1">${tglHari(malam)}, ${jamRonda(db)}</p><p class="mt-2">${anggotaPada(db, malam).map((x, i) => html`${i ? ', ' : ''}${x.is_ketua ? html`<b>${namaRumah(x.nama, x.warga?.no_rumah)} (Ketua)</b>` : namaRumah(x.nama, x.warga?.no_rumah)}`)}</p><a href="#/ronda/${bolehAbsensi() || absensiBuka(malam) ? 'absensi' : 'jadwal'}" class="font-semibold text-navy underline underline-offset-4 inline-block mt-3">${bolehAbsensi() || absensiBuka(malam) ? 'Isi absensi' : 'Lihat jadwal lengkap'}</a></div>` : html`<div class="kartu" id="kartu-ronda"><h2>Ronda Terdekat</h2><p class="mt-2 text-slate-600">Jadwal ronda periode berikutnya belum ditetapkan pengurus.</p><a href="#/ronda/jadwal" class="font-semibold text-navy underline underline-offset-4 inline-block mt-3">Lihat halaman Ronda</a></div>`}
        <div class="kartu ${aktif && 'lg:col-span-2'}"><h2>Agenda Terdekat</h2>${agenda.length ? html`<ul class="mt-2 grid gap-2">${agenda.map((k) => html`<li><b>${k.judul}</b><br><span class="text-[15px] text-slate-600">${tglHari(k.tanggal)}${k.lokasi && `, ${k.lokasi}`}</span></li>`)}</ul>` : html`<p class="text-slate-600 mt-2">Belum ada agenda mendatang.</p>`}</div></section>`;
  },
  setelah() { pantauJam(/^#?\/?(beranda(\/|$)|$)/); },
  aksi: { laporan: () => pdfLaporanBulanan(store.db, bulanKini(), hariIni()), terima: terimaSetoran },
};
