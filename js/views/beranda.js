import { html, ikon, rp, tgl, tglHari, namaBulan, namaRumah } from '../lib/util.js?v=20261231-12';
import { kepala, konfirmasi } from '../lib/ui.js?v=20261231-12';
import { store, hariIni, bolehKasRonda, bolehAbsensi, absensiBuka } from '../data/store.js?v=20261231-12';
import { app, kerjakan, tanggalRonda, bulanKini } from '../lib/app.js?v=20261231-12';
import { kelompokIpl, STATUS_IPL, tagihanBulan, anggotaPada, rondaAktif, jamRonda } from '../lib/logic.js?v=20261231-12';
import { rondaTerdekat, TANDA_TAHAP, pantauJam } from '../lib/waktu-ronda.js?v=20261231-12';
import { kabarTerdekat } from './tunda-ronda.js?v=20261231-12';
import { jam } from '../lib/jam.js?v=20261231-12';
import { sapaanBeranda } from '../lib/sapaan.js?v=20261231-12';
import { kartuSaldo, kartuTagihan, kartuRonda } from './kartu-kas.js?v=20261231-12';
import { bukaDaftarIpl } from './daftar-ipl.js?v=20261231-12';
import { pengingatSaldoBersih, formSaldoBersih } from './saldo-bersih.js?v=20261231-12';
import { pdfLaporanBulanan } from '../lib/pdf.js?v=20261231-12';

export const kotakSetoran = (db) => {
  const titip = db.lintas.titip; if (!titip.length || !bolehKasRonda() || !rondaAktif(db)) return '';
  const malam = Map.groupBy ? Map.groupBy(titip, (s) => s.tanggal_ronda) : titip.reduce((m, s) => m.set(s.tanggal_ronda, [...(m.get(s.tanggal_ronda) || []), s]), new Map());
  return html`<section class="siaga mb-4"><h2 class="font-bold text-navy flex items-center gap-2">${ikon('bell-ring')}Setoran Kompensasi Ronda Menunggu Konfirmasi</h2><p class="text-[15px] mt-1">${titip.length} setoran, total <b>${rp(titip.reduce((a, s) => a + s.nominal, 0))}</b>, masih dipegang Ketua Ronda${store.db.kompensasi_siap && ' (bagian Kas Ronda, kopi/konsumsi regu sudah dipisah)'}. Konfirmasi setelah uangnya Anda terima.</p>
    <div class="grid gap-3 mt-3">${[...malam].map(([t, daftar]) => html`<div class="bg-white rounded-xl border border-[var(--siaga-garis)] p-3"><div class="flex flex-wrap items-center justify-between gap-2"><b>${tgl(t)}, Group ${daftar[0].grup}</b>${daftar.length > 1 && html`<button class="tombol tombol-hijau tombol-kecil" data-act="terima" data-ids="${daftar.map((s) => s.id).join()}">${ikon('check-check')}Terima semua (${rp(daftar.reduce((a, s) => a + s.nominal, 0))})</button>`}</div>
      ${daftar.map((s) => html`<div class="flex items-center justify-between gap-2 mt-2"><span>${s.nama} <span class="text-slate-600">${rp(s.nominal)}</span></span><button class="tombol tombol-garis tombol-kecil" data-act="terima" data-ids="${s.id}">Konfirmasi Terima</button></div>`)}</div>`)}</div></section>`;
};
export async function terimaSetoran(b) {
  const ids = b.dataset.ids.split(','), n = ids.length, total = store.db.lintas.titip.filter((s) => ids.includes(s.id)).reduce((a, s) => a + s.nominal, 0);
  if (!await konfirmasi('Konfirmasi terima setoran?', `${rp(total)} dari ${n} warga akan masuk ke Kas Ronda per ${tgl(tanggalRonda())}.`, { ya: 'Ya, uang sudah diterima' })) return;
  await kerjakan('konfirmasi_setoran', { p_ids: ids, p_tanggal: tanggalRonda() }, `${rp(total)} masuk ke Kas Ronda.`);
}

export default {
  render() {
    const db = store.db, h = hariIni(), b = bulanKini(), s = db.settings, r = kelompokIpl(db, b, h);
    // Malam ronda yang sedang berjalan atau berikutnya, sama persis dengan tab Jadwal; tidak ada berarti pengurus belum menetapkannya.
    const { tanggal: malam, grup: g, tahap } = rondaTerdekat() || {}, aktif = rondaAktif(db);
    const agenda = db.kegiatan.filter((k) => k.tanggal >= h).sort((x, y) => x.tanggal.localeCompare(y.tanggal)).slice(0, 3);
    return html`${sapaanBeranda()}${jam('khusus-hp mb-3')}${kepala('Beranda', `Posisi per ${tgl(h)}.`, html`<button class="tombol tombol-garis" data-act="laporan">${ikon('file-down')}Laporan ${namaBulan(b)}</button>`)}
      ${kabarTerdekat()}
      ${store.db.pin_bawaan ? html`<div class="siaga mb-4 flex flex-wrap items-center gap-3 justify-between"><span><b>PIN Warga masih bawaan (123456).</b> Ganti sebelum portal dibagikan ke warga.</span><a href="#/pengaturan" class="tombol tombol-garis tombol-kecil">Ganti PIN</a></div>` : ''}
      ${kotakSetoran(db)}
      ${pengingatSaldoBersih()}
      <section class="zona" aria-labelledby="zona-a"><h2 class="judul-zona" id="zona-a">Keuangan Blok C</h2>${kartuSaldo()}
        <h3 class="judul-status">Status Tagihan Bulan Ini <small>${namaBulan(b)}</small></h3><div class="tiga-status">${tagihanBulan(db, b).map(kartuTagihan)}</div></section>
      <section class="zona zona-terpisah" aria-labelledby="zona-b"><h2 class="judul-zona" id="zona-b">Dana Terpisah <small>Bukan Kas Blok C</small></h2>${kartuRonda()}</section>
      <section class="grid gap-3 lg:grid-cols-2 zona">
        <div class="kartu"><h2>IPL ${namaBulan(b)}</h2><div class="grid grid-cols-3 gap-2 mt-3 text-center">${[['lunas', 'cap-hijau'], ['menunggak', 'cap-merah'], ['belum', '']].map(([k, c]) => html`<button type="button" class="cap ${c} kotak-ipl" data-act="daftarIpl" data-jenis="${k}"><b class="angka">${r[k].length}</b>${STATUS_IPL[k]}<span>Lihat${ikon('chevron-right', 'w-4 h-4')}</span></button>`)}</div><p class="text-[15px] text-slate-600 mt-3">Dari ${r.wajib} rumah wajib IPL bulan ini${r.kuning > 0 && html`, ${r.kuning} rumah tidak wajib`}. Bayar tanggal ${s.tgl_mulai_bayar}–${s.tgl_jatuh_tempo}. <a href="#/ipl" class="font-semibold text-navy underline underline-offset-4">Lihat matriks IPL</a></p></div>
        ${!aktif ? '' : g ? html`<div class="kartu" id="kartu-ronda"><div class="flex flex-wrap items-center gap-2"><h2>Ronda Terdekat: Group ${g}</h2>${TANDA_TAHAP[tahap]}</div><p class="text-[15px] text-slate-600 mt-1">${tglHari(malam)}, ${jamRonda(db)}</p><p class="mt-2">${anggotaPada(db, malam).map((x, i) => html`${i ? ', ' : ''}${x.is_ketua ? html`<b>${namaRumah(x.nama, x.warga?.no_rumah)} (Ketua)</b>` : namaRumah(x.nama, x.warga?.no_rumah)}`)}</p><a href="#/ronda/${bolehAbsensi() || absensiBuka(malam) ? 'absensi' : 'jadwal'}" class="font-semibold text-navy underline underline-offset-4 inline-block mt-3">${bolehAbsensi() || absensiBuka(malam) ? 'Isi absensi' : 'Lihat jadwal lengkap'}</a></div>` : html`<div class="kartu" id="kartu-ronda"><h2>Ronda Terdekat</h2><p class="mt-2 text-slate-600">Jadwal ronda periode berikutnya belum ditetapkan pengurus.</p><a href="#/ronda/jadwal" class="font-semibold text-navy underline underline-offset-4 inline-block mt-3">Lihat halaman Ronda</a></div>`}
        <div class="kartu ${aktif && 'lg:col-span-2'}"><h2>Agenda Terdekat</h2>${agenda.length ? html`<ul class="mt-2 grid gap-2">${agenda.map((k) => html`<li><b>${k.judul}</b><br><span class="text-[15px] text-slate-600">${tglHari(k.tanggal)}${k.lokasi && `, ${k.lokasi}`}</span></li>`)}</ul>` : html`<p class="text-slate-600 mt-2">Belum ada agenda mendatang.</p>`}</div></section>`;
  },
  setelah() { pantauJam(/^#?\/?(beranda(\/|$)|$)/); },
  aksi: { laporan: () => pdfLaporanBulanan(store.db, bulanKini(), hariIni()), terima: terimaSetoran, saldoBersih: () => formSaldoBersih(), daftarIpl: (x) => { bukaDaftarIpl(x.dataset.jenis); } },
};
