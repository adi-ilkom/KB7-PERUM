// Kompensasi Susulan: warga yang tidak hadir (Alfa, Izin Kerja, Sakit) membayar di hari lain. Dipakai halaman Ronda dan Keuangan > Kas Ronda.
// Uangnya 100% masuk Kas Ronda dan jatah kopi malam itu tidak berubah. Hak dan tanggalnya diperiksa lagi di database.
import { html, ikon, rp, tgl, tglHari, tglPendek, namaRumah, cocokWarga } from '../lib/util.js?v=20261230-17';
import { dialog, formulir, konfirmasi, kosong, gambarIkon } from '../lib/ui.js?v=20261230-17';
import { store, hariIni, muatTahun, bolehKasRonda, kompensasiSiap } from '../data/store.js?v=20261230-17';
import { kerjakan, daftarTahun } from '../lib/app.js?v=20261230-17';
import { rondaAktif, tanggalSaldoBersih, terkunci } from '../lib/logic.js?v=20261230-17';

const TIDAK_HADIR = ['Alfa', 'Izin Kerja', 'Sakit'];
export const bolehSusulan = () => kompensasiSiap() && rondaAktif(store.db) && bolehKasRonda();
/** Benar bila absensi yang sudah tersimpan ini bisa dibayar susulan. */
export const bisaSusulan = (status) => bolehSusulan() && TIDAK_HADIR.includes(status);
export const tombolSusulan = (id) => html`<button type="button" class="tombol tombol-garis tombol-kecil" data-act="susulan" data-id="${id}">${ikon('hand-coins')}Catat Kompensasi Susulan</button>`;
const rumah = (a) => namaRumah(a.nama, store.db.anggota.find((x) => x.id === a.anggota_id)?.warga?.no_rumah);

function formSusulan(id) {
  const db = store.db, a = db.absensi.find((x) => x.id === id), n = db.settings.kompensasi_ronda, t0 = tanggalSaldoBersih(db); if (!a) throw new Error('Absensi tidak ditemukan. Muat ulang halaman.');
  const baris = (l, i) => html`<div class="rekap-baris"><span>${l}</span><b class="!whitespace-normal text-right">${i}</b></div>`;
  formulir({ judul: 'Catat Kompensasi Susulan', tombol: 'Simpan, uang sudah diterima', nilai: { tanggal: hariIni() },
    pengantar: html`<div class="mb-4">${baris('Nama warga', rumah(a))}${baris('Jadwal ronda', `${tglHari(a.tanggal)}, Group ${a.grup}`)}${baris('Status awal', a.status)}${baris('Nominal', rp(n))}</div><p class="catatan mb-4"><b>${rp(n)} masuk 100% ke Kas Ronda.</b> Jatah kopi/konsumsi regu malam itu tidak berubah. Status absensinya menjadi Kompensasi (Susulan).</p>`,
    fields: [{ nama: 'tanggal', label: 'Tanggal bayar', tipe: 'date', wajib: 1, lebar: 1, min: a.tanggal, maks: hariIni(),
      bantuan: db.settings.saldo_bersih_pada && a.tanggal <= t0 ? `Terisi hari ini. Bila uangnya diterima sampai ${tgl(t0)}, pastikan belum ikut dihitung di isian Kas Ronda pada Saldo Bersih.` : 'Terisi hari ini. Ubah bila uangnya diterima di hari lain.' }],
    simpan: (x, kode) => kerjakan('catat_kompensasi_susulan', { p: { absensi_id: id, tanggal: x.tanggal, client_request_id: kode } }, `${rp(n)} dari ${a.nama} masuk ke Kas Ronda.`) });
}
/** Pintasan: semua yang tidak hadir di tahun ini dan tahun lalu, terbaru dulu. */
async function daftarSusulan() {
  const th = hariIni().slice(0, 4), tahun = daftarTahun('ronda').filter((t) => t === th || +t === +th - 1); await Promise.all(tahun.map(muatTahun));
  const daftar = store.db.absensi.filter((a) => TIDAK_HADIR.includes(a.status) && tahun.includes(a.tanggal.slice(0, 4))).sort((a, b) => a.tanggal < b.tanggal ? 1 : a.tanggal > b.tanggal ? -1 : a.nama.localeCompare(b.nama, 'id'));
  const isi = (q) => { const d = daftar.filter((a) => cocokWarga({ nama: a.nama, no_rumah: store.db.anggota.find((x) => x.id === a.anggota_id)?.warga?.no_rumah }, q));
    return d.length ? html`<div class="daftar">${d.map((a) => html`<button type="button" class="w-full text-left" data-act="pilih" data-id="${a.id}"><span class="flex-1 min-w-0"><b class="block">${rumah(a)}</b><span class="block text-sm text-slate-600">Ronda ${tglPendek(a.tanggal)}, Group ${a.grup}${a.catatan && `. ${a.catatan}`}</span></span><span class="cap ${a.status === 'Alfa' ? 'cap-merah' : 'cap-navy'}">${a.status}</span>${ikon('chevron-right', 'w-5 h-5')}</button>`)}</div>` : kosong('users', daftar.length ? 'Nama tidak ditemukan' : 'Tidak ada yang perlu dicatat', daftar.length ? 'Coba kata lain.' : 'Semua absensi yang tersimpan berstatus Hadir atau Kompensasi.'); };
  const d = dialog({ judul: 'Warga Tidak Hadir Ronda', isi: html`<p class="catatan mb-3">Pilih warga yang baru membayar kompensasi. Daftar ini memuat ronda tahun ${tahun.join(' dan ')}; yang lebih lama dicatat lewat Ronda, tab Absensi.</p><input type="search" class="isian mb-2" id="cari-susulan" placeholder="Cari nama atau alamat" aria-label="Cari warga" autocomplete="off"><div id="isi-susulan">${isi('')}</div>`,
    kaki: html`<button type="button" class="tombol tombol-garis" data-tutup>Tutup</button>`,
    saatInput: (e) => { if (e.target.id !== 'cari-susulan') return; const w = d.querySelector('#isi-susulan'); w.innerHTML = isi(e.target.value); gambarIkon(w); },
    aksi: { pilih: (b) => { const { id } = b.dataset; d.close(); formSusulan(id); } } });
}
async function batalSusulan(id) {
  const db = store.db, t = db.transaksi.find((x) => x.id === id), a = db.absensi.find((x) => x.id === t.absensi_id), asal = a?.status_asal || 'status awalnya';
  if (await konfirmasi('Batalkan Kompensasi Susulan?', `${rp(t.jumlah)} (${t.keterangan}) dikeluarkan dari Kas Ronda, dan status absensinya kembali menjadi ${asal}. Catatannya tetap terlihat, dicoret.`, { ya: 'Ya, batalkan', bahaya: true }))
    await kerjakan('batal_kompensasi_susulan', { p_id: id }, 'Kompensasi susulan dibatalkan.');
}
export const bisaBatalSusulan = (t) => !!t && !t.dibatalkan_pada && bolehSusulan() && !terkunci(store.db, t.tanggal.slice(0, 7));
export const aksiSusulan = { susulan: (b) => { formSusulan(b.dataset.id); }, daftarSusulan: () => daftarSusulan(), batalSusulan: (b) => batalSusulan(b.dataset.id) };
