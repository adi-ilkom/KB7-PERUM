import { html, ikon, rp, tgl, tglHari, tglPendek, tambahHari, HARI, alamat, labelAlamat, namaRumah, salin, BULAN_PENDEK, cocokWarga } from '../lib/util.js?v=20261231-11';
import { kepala, subTab, kosong, pilih, formulir, konfirmasi, toast } from '../lib/ui.js?v=20261231-11';
import { store, hariIni, muatData, muatTahun, tahunSiap, adalahAdmin, bolehKasRonda, bolehAbsensi, bolehAnggota, bolehAturRonda, bolehArsipRonda, absensiBuka, kompensasiSiap } from '../data/store.js?v=20261231-11';
import { app, kerjakan, daftarTahun, perluTahun, tahunAda } from '../lib/app.js?v=20261231-11';
import { HURUF, STATUS_RONDA, infoWarga, malamRonda, rekapMalam, TITIP, DITERIMA, daftarGrup, jadwalAktif, jadwalPada, akhirJadwal, halamanJadwal, malamJadwal, malamTerdekat, malamNonaktif, rondaAktif, hariPada, kapanRonda, jamTeks, batasTeks, malamHari, grupPada, liburPada, malamBerikut, anggotaGrup, anggotaPada, catatanGrup, ikutRonda, pesertaRonda, opsiGrup, tanpaRumah, namaLama, petugasMalam, rekapRonda, persen, SYARAT_LENCANA, KET_JATAH, terkunci, statusKas, aturanKompensasi, memakaiBagi } from '../lib/logic.js?v=20261231-11';
import { pdfAbsensi, pdfRekapRonda } from '../lib/pdf.js?v=20261231-11';
import { pencatat, teksWA } from '../lib/laporan-ronda.js?v=20261231-11';
import { tahap, malamSorot, TANDA_TAHAP, pantauJam } from '../lib/waktu-ronda.js?v=20261231-11';
import { posterAktif, aturanPoster, tanpaKompensasi, pasangPoster, unduhPng, unduhPdf } from '../lib/poster.js?v=20261231-11';
import { aksiSusulan, bisaSusulan, bisaBatalSusulan, bolehSusulan, tombolSusulan } from './susulan.js?v=20261231-11';
import { kotakSetoran, terimaSetoran } from './beranda.js?v=20261231-11';
import { aksiTunda, tombolTunda, barisLibur, kabarLibur } from './tunda-ronda.js?v=20261231-11';
import acak from './acak-ronda.js?v=20261231-11';
import { iCariAkhir, akhirDari } from '../lib/lawas.js?v=20261231-11';

const v = { tinggi: 0, malam: null, tahun: null, tahunUang: null, draf: {}, umum: {}, nama: '', hari: '', geser: 0, periode: '', lipat: '', cariRekap: '' };
/** Pengurus berizin bisa mengisi kapan saja; warga hanya selama jendela absensi hari itu. */
const bisaEdit = (t) => !!grupPada(store.db, t) && (bolehAbsensi() || absensiBuka(t));
/** Warga hanya mengisi yang masih kosong; yang sudah tersimpan hanya bisa diubah pengurus. */
const terisi = (t) => new Set(bolehAbsensi() ? [] : petugasMalam(store.db, t).filter((p) => p.status).map((p) => p.anggota_id));
const drafSah = (t) => { const x = terisi(t); return Object.entries(v.draf[t] || {}).filter(([id]) => !x.has(id)); };
const umumTerkunci = (t) => !bolehAbsensi() && !!malamRonda(store.db, t).catatan_umum;
const umumBerubah = (t) => v.umum[t] != null && !umumTerkunci(t) && v.umum[t].trim() !== malamRonda(store.db, t).catatan_umum;
const adaDraf = (t) => bisaEdit(t) && (drafSah(t).length > 0 || umumBerubah(t));
const pilihTahun = (id, act, nilai) => pilih(id, act, nilai, daftarTahun('ronda').map((t) => [t, t]), 'Pilih tahun');
/** Malam yang bisa dipilih di tab Absensi, terbaru dulu: semua malam ronda yang sudah lewat dan satu malam terdekat. Malam nonaktif tidak ikut. */
function daftarMalam() {
  const db = store.db, dekat = malamTerdekat(db, hariIni()), lewat = db.jadwal.flatMap((j) => malamJadwal(db, j)).map((m) => m.tanggal).filter((t) => t < dekat && !malamNonaktif(db, t)).reverse();
  return rondaAktif(db) || !lewat.length ? [dekat, ...lewat] : lewat;
}
const pilihMalam = () => { const h = hariIni(), daftar = daftarMalam(), akhir = daftar[0];
  if (v.hari !== h && !(v.malam && adaDraf(v.malam))) { v.hari = h; v.malam = null; }
  if (v.malam == null) v.malam = akhir <= tambahHari(h, 1) || daftar.length < 2 ? akhir : daftar[1];
  // Setelah lebih dari satu tahun, malamnya dipilih per tahun supaya daftarnya tetap pendek.
  const th = v.malam.slice(0, 4), tahun = [...new Set(daftar.map((t) => t.slice(0, 4)))].map((t) => [t, t]);
  return html`${tahun.length > 1 && pilih('th-malam', 'tahunMalam', th, tahun, 'Pilih tahun ronda')}${pilih('malam', 'malam', v.malam, daftar.filter((t) => t.startsWith(th)).map((t) => [t, `${tgl(t)}, ${grupPada(store.db, t) ? `Group ${grupPada(store.db, t)}` : liburPada(store.db, t) ? 'ditiadakan' : 'belum ada jadwal'}`]), 'Pilih malam ronda')}`; };
/** Ringkasan aturan kompensasi, selalu tampil dan mengikuti tarif di Pengaturan. */
const kartuAturanKompensasi = () => kompensasiSiap() && html`<section class="kartu" aria-label="Aturan Kompensasi Ronda"><h2>Aturan Kompensasi Ronda</h2><ol class="list-decimal pl-5 mt-2 grid gap-1.5">${aturanKompensasi(store.db).map((x) => html`<li>${x}.</li>`)}</ol></section>`;
function aturan() {
  if (kompensasiSiap()) return html`<div class="grid gap-3"><section class="kartu"><h2>Aturan Ronda</h2><div class="mt-2 grid gap-1.5">${tanpaKompensasi(aturanPoster(store.db, store.db.poster?.aturan)).split('\n').filter((b) => b.trim()).map((b) => html`<p>${b}</p>`)}</div></section>${kartuAturanKompensasi()}</div>`;
  const db = store.db, teks = db.poster?.aturan?.trim() ? aturanPoster(db, db.poster.aturan) : '', hari = hariPada(db, malamSorot());
  return teks ? html`<section class="kartu"><h2>Aturan Ronda</h2><div class="mt-2 grid gap-1.5">${teks.split('\n').filter((b) => b.trim()).map((b) => html`<p>${b}</p>`)}</div></section>`
    : html`<section class="kartu"><h2>Aturan Ronda</h2><ol class="list-decimal pl-5 mt-2 grid gap-1.5"><li>Ronda dilakukan ${kapanRonda(hari)} (00.00 s/d ${jamTeks(db.ronda.ronda_jam_selesai)} WIB).</li><li>Uang kompensasi tidak hadir ${rp(db.settings.kompensasi_ronda)} (diserahkan langsung atau transfer ke Ketua Ronda).</li><li>Kondisi sakit parah tidak dikenakan kompensasi.</li><li>Bagi yang bekerja ${hari.length === 1 ? `di malam ${HARI[hari[0]]}` : 'pada malam rondanya'} mohon info kepada ketua group.</li></ol></section>`;
}

/** Tanda untuk anggota yang tidak dijadwalkan: rumahnya tidak dihuni atau dibebaskan. */
const tandaRumah = (w) => w && !pesertaRonda(w) && (w.status === 'Aktif' ? html`<span class="cap cap-emas">Bebas Ronda</span>` : html`<span class="cap cap-merah">Rumah ${w.status}</span>`);

const tombolLapor = (t, kelas = '') => html`<button class="tombol tombol-garis ${kelas}" data-act="pdfAbsen" data-t="${t}">${ikon('file-down')}Unduh PDF Laporan</button><button class="tombol tombol-garis ${kelas}" data-act="waAbsen" data-t="${t}">${ikon('copy')}Salin Teks WA</button>`;
/** Ajakan mengisi, tampil hanya selama jendela warga terbuka dan absensinya masih kosong. */
const undangan = () => absensiBuka(hariIni()) && ['ronda', 'menunggu'].includes(tahap(hariIni())) ? html`<section class="absen-buka mb-3"><p>${ikon('clipboard-check', 'w-6 h-6')}<span><b>Absensi Group ${grupPada(store.db, hariIni())} sedang dibuka sampai pukul ${batasTeks(store.db)} WIB.</b> Semua warga boleh mengisi lewat tab Absensi, cukup tulis nama pencatat.</span></p></section>` : '';
/** Tombol absensi di kartu jadwal: laporan setelah ada yang tersimpan, atau pintasan mengisi selama masih kosong (warga: sampai batas absensi; pengurus berizin: seterusnya). */
function tombolAbsen(t) {
  const h = hariIni(); if (t > tambahHari(h, 1) || !tahunSiap(t.slice(0, 4))) return '';
  if (petugasMalam(store.db, t).some((p) => p.status)) return html`<button class="tombol tombol-garis tombol-kecil" data-act="bukaAbsen" data-t="${t}">${ikon('clipboard-check')}Lihat absensi</button>${tombolLapor(t, 'tombol-kecil')}`;
  return t <= h && bisaEdit(t) && html`<button class="tombol tombol-hijau tombol-kecil" data-act="bukaAbsen" data-t="${t}">${ikon('clipboard-check')}Isi Absensi</button>`;
}

/** Halaman jadwal yang dibuka pertama kali: siklus yang memuat malam terdekat. Di arsip: siklus terakhir yang sudah berjalan. */
function halamanAwal(dekat) {
  const d = store.db.jadwal, kunci = d.map((j) => `${j.mulai}+${j.jumlah_regu}+${j.libur.length}+${j.hari_aktif}`).join() + rondaAktif(store.db); if (v.periode !== kunci) { v.periode = kunci; v.geser = 0; }   // jadwal berganti: kembali ke siklus terdekat
  if (arsip()) return Math.max(0, iCariAkhir(d, (j) => j.mulai <= hariIni()));
  const i = d.indexOf(jadwalPada(store.db, dekat)); return i >= 0 ? i : d.findIndex((j) => j.mulai > dekat) >= 0 ? d.findIndex((j) => j.mulai > dekat) : dekat < d[0].mulai ? 0 : d.length;
}
const halaman = (dekat) => { const n = halamanAwal(dekat) + v.geser; return arsip() ? Math.min(store.db.jadwal.length - 1, Math.max(0, n)) : n; };
const tombolAktif = html`<button class="tombol tombol-utama mt-2" data-act="keAktif">${ikon('calendar-check')}Kembali ke Periode Aktif</button>`;
/** Pengganti daftar regu bila tidak satu pun malam di rentang ini punya jadwal resmi. */
function periodeKosong(dari, sampai) {
  const db = store.db, awal = db.jadwal[0].mulai, lanjut = db.jadwal.find((j) => j.mulai > sampai);
  if (sampai < awal) return kosong('calendar-days', 'Belum Ada Data Jadwal', `Pencatatan jadwal ronda pada portal dimulai sejak ${tgl(awal)}.`, tombolAktif);
  return kosong('calendar-days', 'Jadwal Belum Tersedia', 'Jadwal ronda untuk periode ini belum ditetapkan oleh pengurus.', html`<p class="text-sm">${lanjut ? `Jadwal resmi berikutnya dimulai ${tgl(lanjut.mulai)}.` : `Jadwal resmi terakhir tercatat hingga ${tgl(akhirJadwal(db, jadwalAktif(db)))}.`}</p>${tombolAktif}`);
}
/** Siklus terakhir sudah habis: pengurus diajak memulai yang baru. */
function ajakan() {
  const db = store.db, admin = adalahAdmin(); if (!rondaAktif(db) || !bolehAturRonda() || malamBerikut(db, hariIni())) return '';
  return html`<section class="siaga mb-3" id="ajakan-siklus"><b>Belum ada jadwal ronda berikutnya.</b> Siklus terakhir berakhir ${tgl(akhirJadwal(db, jadwalAktif(db)))}. ${admin ? 'Mulai jadwal baru lewat Acak Jadwal, atau lanjutkan dengan anggota grup yang sama lewat Pengaturan Ronda.' : 'Lanjutkan dengan anggota grup yang sama lewat Pengaturan Ronda, atau minta Admin mengacak jadwal baru.'}
    <div class="flex flex-wrap gap-2 mt-3">${admin && html`<a href="#/ronda/acak" class="tombol tombol-hijau tombol-kecil">${ikon('shuffle')}Acak Jadwal</a>`}<a href="#/pengaturan" class="tombol tombol-garis tombol-kecil">${ikon('calendar-days')}Atur tanggal mulai siklus baru</a></div></section>`;
}
function jadwal() {
  const db = store.db, dekat = malamSorot(), h = halaman(dekat), { daftar, mulai, akhir } = halamanJadwal(db, h, dekat), dibekukan = arsip();
  // Arsip tahun lain dimuat dulu supaya diketahui malam mana yang absensinya sudah terisi; setelah itu layar digambar ulang.
  for (const th of new Set(daftar.filter((j) => j.grup && j.tanggal <= tambahHari(hariIni(), 1)).map((j) => j.tanggal.slice(0, 4)))) perluTahun(th);
  // Satu sorotan saja: selama malam ini masih berjalan, jadwal berikutnya belum diberi lencana Terdekat.
  const terdekat = dibekukan ? null : liburPada(db, dekat) ? malamBerikut(db, dekat)?.tanggal : tahap(dekat) === 'mendatang' ? dekat : null;
  const baris = (j) => liburPada(db, j.tanggal) ? barisLibur(j.tanggal, j.tanggal === dekat) : !j.grup ? html`<div class="${j.tanggal === dekat && 'bg-[var(--kini)]'}"><span class="tanpa-regu">${ikon('calendar-days', 'w-5 h-5')}</span><div class="min-w-0"><p class="font-bold text-navy">${tglHari(j.tanggal)}</p><p class="text-[15px] text-slate-600">${malamNonaktif(db, j.tanggal) ? 'Ronda dinonaktifkan' : 'Jadwal belum tersedia'}</p></div></div>` : html`<div class="!items-start ${j.tanggal === dekat && 'bg-[var(--kini)]'}"><span class="w-11 h-11 rounded-xl bg-navy text-white font-extrabold text-lg grid place-items-center flex-none">${j.grup}</span><div class="min-w-0"><p class="font-bold text-navy">${tglHari(j.tanggal)} ${j.tanggal === terdekat ? TANDA_TAHAP.mendatang : tahap(j.tanggal) !== 'mendatang' && TANDA_TAHAP[tahap(j.tanggal)]}</p><p class="text-[15px] text-slate-600">${anggotaPada(store.db, j.tanggal).map((a, i) => html`${i ? ', ' : ''}${namaRumah(a.nama, a.warga?.no_rumah)}${a.is_ketua && html` <span class="cap cap-navy !py-0">Ketua</span>`}`)}</p><div class="flex flex-wrap gap-2 mt-2 empty:hidden">${tombolAbsen(j.tanggal)}${tombolTunda(j.tanggal)}</div></div></div>`;
  // Yang sudah selesai dilipat di bawah hanya bila di rentang ini masih ada jadwal yang belum selesai.
  const nyata = (j) => j.grup || liburPada(db, j.tanggal), lewat = daftar.filter((j) => tahap(j.tanggal) === 'selesai'), depan = daftar.filter((j) => !lewat.includes(j)), jumlah = lewat.filter(nyata).length, lipat = !dibekukan && jumlah > 0 && depan.some(nyata), buka = v.lipat === mulai;
  return html`${undangan()}${ajakan()}<div class="grid gap-3 lg:grid-cols-[1fr_340px] items-start"><section class="kartu kartu-rapat"><div class="flex items-center justify-between gap-2 p-3 pl-4 border-b border-slate-200"><h2>${tglPendek(mulai)} – ${tglPendek(akhir)}</h2><span class="flex"><button class="tombol-ikon" data-act="geser" data-n="-1" aria-label="Siklus sebelumnya" ${dibekukan && h <= 0 && html`disabled`}>${ikon('chevron-left')}</button><button class="tombol-ikon" data-act="geser" data-n="1" aria-label="Siklus berikutnya" ${dibekukan && h >= db.jadwal.length - 1 && html`disabled`}>${ikon('chevron-right')}</button></span></div>
    ${daftar.some((j) => nyata(j) || malamNonaktif(db, j.tanggal)) ? html`<div class="daftar">${(lipat ? depan : daftar).map(baris)}</div>${lipat && html`<button type="button" id="lipat-selesai" class="lipat-selesai" data-act="lipatSelesai" data-m="${mulai}" aria-expanded="${String(buka)}">${ikon('circle-check', 'w-5 h-5')}<span>Sudah Selesai (${jumlah} jadwal)</span>${ikon(buka ? 'chevron-up' : 'chevron-down', 'w-5 h-5')}</button>${buka && html`<div class="daftar daftar-selesai">${lewat.map(baris)}</div>`}`}` : periodeKosong(mulai, akhir)}</section>${aturan()}</div>`;
}
/** Petugas satu malam dengan perubahan yang belum disimpan. */
const isiMalam = (t) => { const draf = bisaEdit(t) ? Object.fromEntries(drafSah(t)) : {}; return petugasMalam(store.db, t).map((p) => { const status = draf[p.anggota_id]?.status ?? p.status; return { ...p, status, catatan: draf[p.anggota_id]?.catatan ?? p.catatan, nominal: status === 'Kompensasi' && p.status === status ? p.nominal : 0 }; }); };
const infoDraf = (t) => { const n = drafSah(t).length + umumBerubah(t); return n ? `${n} perubahan belum disimpan` : 'Semua perubahan tersimpan'; };
const barisUang = (l, ket, n) => html`<div class="rekap-baris"><span>${l}<small>${ket}</small></span><b class="angka">${rp(n)}</b></div>`;
/** Porsi kopi, porsi Kas Ronda, dan susulan satu malam. */
const rincianBagi = (r) => kompensasiSiap() && (r.total > 0 || r.susulan.length > 0) && html`<div class="mt-2">${r.total > 0 && html`${barisUang('Kopi/konsumsi regu ronda', r.kopi ? 'Langsung dipakai regu, tanpa konfirmasi Bendahara' : 'Tidak ada', r.kopi)}${barisUang('Masuk Kas Ronda', statusKas(r), r.kas)}<p class="bantuan">${r.ket}</p>`}
    ${r.susulan.length > 0 && html`${barisUang(html`Kompensasi susulan <span class="cap cap-emas">Susulan</span>`, `${r.susulan.map((p) => p.nama).join(', ')}. 100% masuk Kas Ronda, tidak mengubah jatah kopi`, r.totalSusulan)}<div class="rekap-baris jumlah"><span>Total masuk Kas Ronda dari malam ini</span><b class="angka">${rp(r.kas + r.totalSusulan)}</b></div>`}</div>`;
function kartuRekap(isi, m) {
  const r = rekapMalam(store.db, isi, v.malam);
  return html`<section class="kartu mt-3" aria-label="Rekapitulasi Ronda"><h2>Rekapitulasi Ronda</h2><div class="rekap-ronda">${[...STATUS_RONDA.map((s) => [s, r.jumlah[s], { Hadir: 'cap-hijau', Alfa: 'cap-merah', Kompensasi: 'cap-emas' }[s] || 'cap-navy']), ['Belum diisi', r.belum, '']].map(([l, n, c]) => html`<div class="cap ${c}"><b class="angka">${n}</b>${l}</div>`)}</div>
    <div class="rekap-uang"><div><p class="text-sm font-semibold text-slate-600">Total Uang Kompensasi</p><p class="angka">${r.rumus} = <b>${rp(r.total)}</b></p></div>${adalahAdmin() && !arsip() && html`<a class="tautan text-sm" href="#/pengaturan">Ubah tarif</a>`}</div>
    ${rincianBagi(r)}
    ${r.kompensasi.length ? html`<p class="mt-2 text-[15px]"><b>Warga kompensasi:</b> ${r.kompensasi.map((p) => namaRumah(p.nama, p.warga?.no_rumah)).join(', ')}</p>` : ''}
    ${m.catatan_umum && html`<p class="catatan mt-3 whitespace-pre-line break-words"><b>Catatan umum:</b> ${m.catatan_umum}</p>`}${pencatat(m).map((b) => html`<p class="mt-2 text-sm text-slate-600">${b}</p>`)}</section>`;
}
function absensi() {
  const pil = pilihMalam(), t = v.malam;
  if (!jadwalPada(store.db, t)) return html`<div class="flex flex-wrap gap-2 mb-3">${pil}</div><div class="kartu kartu-rapat">${kosong('calendar-days', 'Jadwal ronda untuk tanggal ini belum tersedia', `${tglHari(t)} berada di luar periode jadwal resmi, jadi absensinya belum bisa diisi.`)}</div>`;
  if (liburPada(store.db, t)) return html`<div class="flex flex-wrap gap-2 mb-3">${pil}</div>${kabarLibur(t, true)}`;
  const tunggu = perluTahun(t.slice(0, 4)); if (tunggu) return html`<div class="flex flex-wrap gap-2 mb-3">${pil}</div>${tunggu}`;
  const db = store.db, pengurus = bolehAbsensi(), warga = !pengurus && absensiBuka(t), edit = pengurus || warga, isi = isiMalam(t), m = malamRonda(db, t), beku = terisi(t);
  return html`<div class="flex flex-wrap gap-2 mb-3">${pil}${tombolLapor(t)}${edit && html`<button class="tombol tombol-garis" data-act="semuaHadir">${ikon('check-check')}Isi sisanya Hadir</button>`}</div>
    ${!db.absen_siap && adalahAdmin() ? html`<div class="siaga mb-3"><b>Database belum diperbarui.</b> Jalankan migrasi-absensi-ronda-warga.sql di SQL Editor Supabase agar warga bisa mengisi absensi.</div>` : ''}
    ${warga ? html`<div class="absen-buka mb-3"><p>${ikon('lock-open', 'w-5 h-5')}<span><b>Pengisian warga sedang dibuka sampai pukul ${batasTeks(db)} WIB.</b> Isi kehadiran yang masih kosong, lalu tulis nama pencatat. Setelah disimpan, perubahan hanya bisa dilakukan pengurus.</span></p></div>` : !edit && html`<div class="absen-kunci mb-3">${ikon('lock', 'w-5 h-5')}<span><b>Absensi terkunci.</b> ${arsip() ? 'Arsip ini hanya bisa dibaca selama ronda dinonaktifkan' : infoWarga(db, hariIni())}.</span></div>`}
    <div class="kartu kartu-rapat"><div class="p-4 border-b border-slate-200"><h2>Group ${grupPada(db, t)}, ${tglHari(t)}</h2></div>
    ${isi.length ? html`<div class="daftar">${isi.map((p) => { const susulan = !!p.asal, kunci = susulan || p.setoran?.status === DITERIMA, lewat = kompensasiSiap() && t < hariIni() && ['Alfa', 'Sakit', 'Izin Kerja'].includes(p.tersimpan), ubah = edit && !beku.has(p.anggota_id); return html`<div class="flex-wrap"><div class="flex-1 min-w-[150px]"><p class="font-semibold">${p.nama} ${p.ketua && html`<span class="cap cap-navy">Ketua</span>`} ${tandaRumah(p.warga)}</p>${p.warga?.no_rumah && html`<p class="text-sm text-slate-600">${alamat(p.warga.no_rumah)}</p>`}${susulan ? html`<p class="text-sm text-slate-600"><span class="cap cap-emas">Kompensasi (Susulan)</span> Status awal ${p.asal}. ${rp(p.nominal)}${p.susulan && ` dibayar ${tglPendek(p.susulan.tanggal)}`}, 100% masuk Kas Ronda.</p>` : p.status === 'Kompensasi' && html`<p class="text-sm text-slate-600">${rp(p.nominal || db.settings.kompensasi_ronda)}${p.setoran && (memakaiBagi(db, t) ? `. Bagian Kas Ronda ${rp(p.setoran.nominal)}: ${p.setoran.status}` : `: ${p.setoran.status}`)}</p>`}${bisaSusulan(p.tersimpan) && html`<p class="mt-1.5">${tombolSusulan(p.absensi_id)}</p>`}${susulan && bisaBatalSusulan(p.susulan) && html`<button type="button" class="tautan-batal" data-act="batalSusulan" data-id="${p.susulan.id}">Batalkan susulan</button>`}${!ubah && p.catatan && html`<p class="text-sm text-slate-600 break-words">${p.catatan}</p>`}</div>
      ${ubah ? html`<div class="grid gap-2 w-full lg:w-auto"><div class="pil-status" role="radiogroup" aria-label="Status ${p.nama}">${STATUS_RONDA.map((s) => html`<label class="s-${s.replace(' ', '')}"><input type="radio" id="st-${p.anggota_id}-${s.replace(' ', '')}" name="st-${p.anggota_id}" value="${s}" data-ubah="status" data-id="${p.anggota_id}" ${p.status === s && html`checked`} ${(kunci || (lewat && s === 'Kompensasi')) && html`disabled`}><span>${s}</span></label>`)}</div>${p.status && html`<input class="isian !min-h-[40px]" id="ct-${p.anggota_id}" maxlength="200" placeholder="Keterangan (opsional)" aria-label="Keterangan ${p.nama}" value="${p.catatan}" data-ketik="catatan" data-id="${p.anggota_id}">`}</div>` : html`<span class="cap ${{ Hadir: 'cap-hijau', Alfa: 'cap-merah', Kompensasi: 'cap-emas' }[p.status] || ''}">${susulan ? 'Kompensasi (Susulan)' : p.status || 'Belum diisi'}</span>`}</div>`; })}</div>` : kosong('users', 'Belum ada anggota di group ini')}
    ${edit && html`${db.absen_siap && html`<div class="p-4 border-t border-slate-200 grid gap-3">${umumTerkunci(t) ? html`<p class="catatan whitespace-pre-line break-words"><b>Catatan umum:</b> ${m.catatan_umum}</p>` : html`<div class="kolom"><label for="catatan-umum">Catatan Umum Ronda (opsional)</label><textarea id="catatan-umum" class="isian" rows="2" maxlength="1000" placeholder="mis. kondisi keamanan malam itu, titipan uang kompensasi" data-ketik="umum">${v.umum[t] ?? m.catatan_umum}</textarea></div>`}
      ${warga && html`<div class="kolom"><label for="nama-pencatat">Nama Pengisi / Pencatat <span class="text-red-700" aria-hidden="true">*</span></label><input id="nama-pencatat" class="isian" maxlength="60" autocomplete="name" required placeholder="mis. Hengki" value="${v.nama}" data-ketik="nama"><p class="bantuan">Nama ini tampil di halaman dan laporan PDF.</p></div>`}</div>`}
    <div class="p-4 border-t border-slate-200 flex flex-wrap items-center gap-3 lg:sticky lg:bottom-0 bg-white"><button class="tombol tombol-utama" id="simpan-absen" data-act="simpanAbsen" ${!adaDraf(t) && html`disabled`}>${ikon('save')}Simpan absensi</button><span class="text-sm text-slate-600" id="info-draf">${infoDraf(t)}</span></div>`}</div>
    ${kartuRekap(isi, m)}
    ${edit && html`<p class="catatan mt-3">${kompensasiSiap() ? `Pilih Kompensasi hanya bila uang ${rp(db.settings.kompensasi_ronda)} sudah dibayar. Bagian 50% untuk Kas Ronda berstatus "${TITIP}" sampai dikonfirmasi; bagian kopi/konsumsi langsung dipakai regu. Yang tidak hadir dan belum bayar dicatat Alfa, Izin Kerja, atau Sakit. Bila membayar di hari lain, pakai Catat Kompensasi Susulan.` : `Memilih Kompensasi otomatis mencatat ${rp(db.settings.kompensasi_ronda)} berstatus "${TITIP}" sampai Bendahara mengonfirmasi penerimaannya. Nominalnya tidak bisa diubah di sini.`}</p>`}`;
}
function kompensasi() {
  const th = v.tahunUang = tahunAda('ronda', v.tahunUang), pil = html`<div class="flex flex-wrap gap-2 mb-3">${pilihTahun('th-uang', 'tahunUang', th)}</div>`, tunggu = perluTahun(th); if (tunggu) return html`${kotakSetoran(store.db)}${pil}${tunggu}`;
  // Yang masih dititipkan selalu tampil, dari tahun mana pun.
  const db = store.db, daftar = db.setoran.filter((s) => s.status === TITIP || s.tanggal_ronda.startsWith(th)).reverse(), titip = daftar.filter((s) => s.status === TITIP), jml = (d) => rp(d.reduce((a, s) => a + s.nominal, 0));
  if (kompensasiSiap()) return kompensasiMalam(th, pil, titip, jml);
  return html`${kotakSetoran(db)}${pil}<div class="grid grid-cols-2 gap-3 mb-3"><div class="kartu dana w-emas"><h3>Dipegang Ketua Ronda</h3><p class="nilai angka mt-1">${jml(titip)}</p><p class="text-sm text-slate-600">${titip.length} setoran</p></div><div class="kartu dana w-hijau"><h3>Sudah diterima Bendahara, ronda ${th}</h3><p class="nilai angka mt-1">${jml(daftar.filter((s) => s.status === DITERIMA))}</p><p class="text-sm text-slate-600">${daftar.length - titip.length} setoran</p></div></div>
    <div class="kartu kartu-rapat">${daftar.length ? html`<div class="daftar">${daftar.map((s) => html`<div><div class="flex-1 min-w-0"><p class="font-semibold">${s.nama} <span class="angka">${rp(s.nominal)}</span></p><p class="text-sm text-slate-600">Ronda ${tglPendek(s.tanggal_ronda)}, Group ${s.grup}${s.tanggal_terima ? `. Diterima ${tglPendek(s.tanggal_terima)}` : ''}</p></div><span class="cap !whitespace-normal ${s.status === TITIP ? 'cap-emas' : 'cap-hijau'}">${s.status}</span>${bolehKasRonda() && !arsip() && s.status === DITERIMA && !terkunci(db, s.tanggal_terima.slice(0, 7)) && html`<button class="tombol-ikon" data-act="batalTerima" data-id="${s.id}" aria-label="Batalkan konfirmasi ${s.nama}" title="Batalkan konfirmasi">${ikon('undo-2')}</button>`}</div>`)}</div>` : kosong('banknote', 'Belum ada kompensasi', 'Catatan muncul saat status Kompensasi diisi di absensi.')}</div>`;
}
/** Riwayat per malam: total kompensasi, porsi kopi, porsi Kas Ronda beserta statusnya, dan susulan. */
function kompensasiMalam(th, pil, titip, jml) {
  const db = store.db, malam = [...new Set(db.absensi.filter((a) => a.status === 'Kompensasi' && a.tanggal.startsWith(th)).map((a) => a.tanggal))].sort().reverse().map((t) => ({ t, r: rekapMalam(db, petugasMalam(db, t), t) })), total = (f) => malam.reduce((a, { r }) => a + f(r), 0);
  const setoran = (p) => { const s = p.setoran; return html`<div class="rekap-baris anak"><span>${p.nama} membayar ${rp(p.nominal)}${s && html`<small>Bagian Kas Ronda ${rp(s.nominal)}: ${s.status}${s.tanggal_terima ? `, ${tglPendek(s.tanggal_terima)}` : ''}</small>`}</span>${bolehKasRonda() && !arsip() && s?.status === DITERIMA && !terkunci(db, s.tanggal_terima.slice(0, 7)) && html`<button class="tombol-ikon" data-act="batalTerima" data-id="${s.id}" aria-label="Batalkan konfirmasi ${s.nama}" title="Batalkan konfirmasi">${ikon('undo-2')}</button>`}</div>`; };
  return html`${kotakSetoran(db)}<div class="flex flex-wrap items-center gap-2">${pil}${bolehSusulan() && html`<button class="tombol tombol-garis mb-3" data-act="daftarSusulan">${ikon('hand-coins')}Catat Kompensasi Susulan</button>`}</div>
    <div class="grid grid-cols-2 gap-3 mb-3">${[['w-emas', 'Dipegang Ketua Ronda', jml(titip), `${titip.length} setoran belum dikonfirmasi`], ['w-hijau', `Sudah masuk Kas Ronda, ronda ${th}`, rp(total((r) => r.diterima)), 'Dari pembagian malam ronda'], ['w-navy', `Kopi/konsumsi regu, ronda ${th}`, rp(total((r) => r.kopi)), 'Tidak masuk Kas Ronda'], ['w-biru', `Susulan, ronda ${th}`, rp(total((r) => r.totalSusulan)), '100% masuk Kas Ronda']].map(([w, l, n, k]) => html`<div class="kartu dana ${w}"><h3>${l}</h3><p class="nilai angka mt-1">${n}</p><p class="text-sm text-slate-600">${k}</p></div>`)}</div>
    ${malam.length ? html`<div class="grid gap-3 lg:grid-cols-2 items-start">${malam.map(({ t, r }) => html`<section class="kartu" aria-label="Kompensasi ronda ${tgl(t)}"><h2>${tglHari(t)}, Group ${grupPada(db, t)}</h2><div class="rekap-uang !mt-2"><div><p class="text-sm font-semibold text-slate-600">Total kompensasi malam itu</p><p class="angka">${r.rumus} = <b>${rp(r.total)}</b></p></div></div>${rincianBagi(r)}${r.kompensasi.map(setoran)}
      ${r.susulan.map((p) => html`<div class="rekap-baris anak"><span>${p.nama} <span class="cap cap-emas">Susulan</span><small>Status awal ${p.asal}${p.susulan && `, dibayar ${tglPendek(p.susulan.tanggal)}`}</small></span>${bisaBatalSusulan(p.susulan) && html`<button class="tombol-ikon" data-act="batalSusulan" data-id="${p.susulan.id}" aria-label="Batalkan susulan ${p.nama}" title="Batalkan susulan">${ikon('undo-2')}</button>`}</div>`)}</section>`)}</div>` : html`<div class="kartu kartu-rapat">${kosong('banknote', 'Belum ada kompensasi', 'Catatan muncul saat status Kompensasi diisi di absensi.')}</div>`}
    <div class="mt-3">${kartuAturanKompensasi()}</div>`;
}
function anggota() {
  const usang = store.db.anggota.filter((a) => a.aktif && !ikutRonda(a)), belum = belumGrup().length, lepas = tanpaRumah(store.db), atur = bolehAnggota();
  return html`${atur && html`<button class="tombol tombol-utama mb-3" data-act="tambahAnggota">${ikon('user-plus')}Tambah anggota${belum > 0 && html` <span class="hitungan">${belum}</span>`}</button>`}
  ${atur && belum > 0 ? html`<div class="siaga mb-3" id="belum-grup"><b>${belum} warga wajib ronda belum masuk grup.</b> Tekan Tambah anggota untuk memasukkannya. Jadwal yang berjalan tidak diacak ulang.</div>` : ''}
  ${atur && lepas.length ? html`<div class="siaga mb-3" id="nama-lama"><b>${lepas.length} nama lama belum ada di Data Warga.</b> Mereka tetap ikut jadwal sampai periode ini selesai. Tekan ${ikon('link', 'w-4 h-4 inline')} Hubungkan supaya blok rumahnya tampil dan ikut jadwal berikutnya.</div>` : ''}
  ${bolehAnggota() && usang.length ? html`<div class="siaga mb-3"><b>${usang.length} anggota tidak dijadwalkan</b> karena Bebas Ronda, atau rumahnya Kosong/Pindah: ${usang.map((a) => `${a.nama} (Group ${a.grup})`).join(', ')}.</div>` : ''}<div class="grid gap-3 md:grid-cols-2 xl:grid-cols-3">${daftarGrup(store.db).map((g) => { const d = catatanGrup(store.db, g); return html`<section class="kartu kartu-rapat"><div class="px-4 py-3 border-b border-slate-200 flex justify-between"><h2>Group ${g} ${atur && d.length > 0 && !d.some((a) => a.is_ketua && ikutRonda(a)) && html`<span class="cap cap-emas">Belum ada Ketua</span>`}</h2><span class="text-slate-600">${anggotaGrup(store.db, g).length} orang</span></div><ul class="px-4 py-2">${d.map((a) => html`<li class="flex items-center gap-2 min-h-[44px] py-1"><span class="flex-1 min-w-0 break-words">${a.nama} ${a.is_ketua && html`<span class="cap cap-navy">Ketua</span>`} ${a.catatan && html`<span class="cap cap-emas">${a.catatan}</span>`} ${tandaRumah(a.warga)}${a.warga?.no_rumah && html`<span class="block text-sm text-slate-600">${alamat(a.warga.no_rumah)}</span>`}${atur && !a.warga && html`<span class="block text-sm text-slate-600">Belum di Data Warga</span>`}</span>${atur && !a.warga && html`<button class="tombol-ikon -mr-2" data-act="ubahAnggota" data-id="${a.id}" aria-label="Hubungkan ${a.nama} ke Data Warga" title="Hubungkan ke Data Warga">${ikon('link', 'w-4 h-4')}</button>`}${atur && html`<button class="tombol-ikon" data-act="ubahAnggota" data-id="${a.id}" aria-label="Ubah ${a.nama}">${ikon('pencil', 'w-4 h-4')}</button><button class="tombol-ikon hapus -ml-2 -mr-2" data-act="hapusAnggota" data-id="${a.id}" aria-label="Keluarkan ${a.nama}">${ikon('user-minus', 'w-4 h-4')}</button>`}</li>`)}</ul></section>`; })}</div>`;
}
const lencana = (l) => l && html`<span class="cap ${l === 'Teladan' ? 'cap-emas' : 'cap-hijau'}">${ikon(l === 'Teladan' ? 'award' : 'thumbs-up', 'w-3.5 h-3.5')}${l}</span>`;
const persenTeks = (x) => persen(x) == null ? '-' : persen(x) + '%';
const papan = (r, th) => html`<section class="kartu papan mb-3"><h2>${ikon('trophy')}Papan Apresiasi Ronda ${th}</h2>${r.papan.length ? html`<p class="papan-ket">Terima kasih untuk warga paling rajin ronda. Capaian yang sama berbagi peringkat.</p>
    <ol class="papan-isi">${r.papan.map((o) => html`<li><b class="papan-no" aria-label="Peringkat ${o.peringkat}">#${o.peringkat}</b><div><p class="papan-nama">${o.nama}</p>${o.warga?.no_rumah && html`<p class="papan-rumah">${alamat(o.warga.no_rumah)}</p>`}<p class="papan-capai"><b class="angka">${o.Hadir}/${o.total} • ${persenTeks(o)}</b>${lencana(o.lencana)}</p></div></li>`)}</ol>`
  : html`<p class="papan-ket">${r.total ? `Belum ada warga yang tercatat hadir di tahun ${th}.` : `Belum ada absensi ronda di tahun ${th}.`} Papan apresiasi muncul otomatis setelah ronda tahun ini berjalan.</p>`}</section>`;
const barisRekap = (r) => {
  const daftar = r.orang.filter((o) => cocokWarga({ nama: o.nama, no_rumah: o.warga?.no_rumah }, v.cariRekap));
  return daftar.length ? html`<section class="kartu kartu-rapat gulir" data-gulir="rekap"><table class="tabel tabel-rekap"><thead><tr><th class="ka">#</th><th>Nama</th><th class="ka">Jatah</th>${STATUS_RONDA.map((s) => html`<th class="ka">${s}</th>`)}<th class="ka">% Hadir</th></tr></thead><tbody>${daftar.map((o) => html`<tr><td class="ka font-bold">${o.peringkat ?? '-'}</td><td class="font-semibold">${o.nama} ${lencana(o.lencana)}${o.warga?.no_rumah && html`<span class="block text-[13px] font-medium text-slate-600 whitespace-nowrap">${alamat(o.warga.no_rumah)}</span>`}</td><td class="ka">${o.total}</td>${STATUS_RONDA.map((s) => html`<td class="ka">${o[s]}</td>`)}<td class="ka font-bold">${persenTeks(o)}</td></tr>`)}</tbody></table></section>` : html`<div class="kartu">${kosong('search', 'Nama tidak ditemukan', 'Coba kata lain atau kosongkan pencarian.')}</div>`;
};
function rekap() {
  const th = v.tahun = tahunAda('ronda', v.tahun), tunggu = perluTahun(th); if (tunggu) return html`<div class="mb-3">${pilihTahun('th-ronda', 'tahun', th)}</div>${tunggu}`;
  const r = rekapRonda(store.db, th);
  return html`<div class="flex flex-wrap gap-2 mb-3">${pilihTahun('th-ronda', 'tahun', th)}<button class="tombol tombol-garis" data-act="pdfRekap">${ikon('file-down')}Rekap & Jadwal PDF</button></div>
    <section class="kartu mb-3"><h2>Kehadiran Ronda Blok C, ${th}</h2><dl class="angka-ronda">${[['Rata-rata kehadiran', persenTeks(r)], ['Malam ronda', r.malam], ['Total kehadiran', r.Hadir]].map(([l, n]) => html`<div><dt>${l}</dt><dd class="angka">${n}</dd></div>`)}</dl>
      <p class="tren-judul">Persentase kehadiran per bulan (%)</p><ol class="tren">${r.bulan.map((b, i) => html`<li title="${BULAN_PENDEK[i]} ${th}: ${b.total ? `${b.Hadir} hadir dari ${b.total} jatah (${persen(b)}%), ${b.malam} malam` : 'belum ada absensi'}"><b class="angka">${persen(b) ?? '-'}</b><span class="tren-batang"><i style="height:${persen(b) || 0}%"></i></span><span>${BULAN_PENDEK[i]}</span></li>`)}</ol></section>
    ${papan(r, th)}
    <div class="saringan"><input id="cari-rekap" type="search" class="isian kotak-cari" placeholder="Cari nama atau alamat" aria-label="Cari nama di rekap" data-ketik="cariRekap" value="${v.cariRekap}"></div>
    ${barisRekap(r)}
    <div class="syarat-lencana">${SYARAT_LENCANA.map(([l, s]) => html`<p>${lencana(l)} ${s}</p>`)}<p>${KET_JATAH}</p></div>`;
}
/** Warga wajib ronda yang belum masuk grup. */
const belumGrup = () => store.db.warga.filter((w) => pesertaRonda(w) && !w.grup_ronda);
function formAnggota(a) {
  const tertaut = !!a?.warga_id, grup = opsiGrup(store.db), mirip = (w) => !!a && namaLama({ anggota: [{ ...a, warga: null }] }, w) != null;
  // Saat menghubungkan nama lama, warga yang namanya mirip tampil paling atas.
  const calon = store.db.warga.filter((w) => pesertaRonda(w) && (!w.grup_ronda || w === a?.warga)).sort((x, y) => mirip(y) - mirip(x));
  formulir({ judul: a ? `Ubah ${a.nama}` : 'Tambah anggota ronda', nilai: a ? { ...a, warga_id: a.warga?.id || '' } : { grup: grup.sedikit },
    fields: [tertaut && { tipe: 'info', isi: html`<div class="catatan"><b>${a.nama}</b> ${tandaRumah(a.warga)}<br>${labelAlamat(a.warga?.no_rumah)}. Nama dan alamat diubah lewat Data Warga.</div>` },
      a && !tertaut && { nama: 'nama', label: 'Nama', wajib: 1, lebar: 1 },
      !tertaut && { nama: 'warga_id', label: a ? 'Hubungkan ke Data Warga' : `Warga wajib ronda yang belum masuk grup (${calon.length})`, tipe: 'warga', wajib: !a, daftar: calon, bantuan: a ? 'Grup dan riwayat absensinya tetap. Setelah terhubung, nama dan blok rumah mengikuti Data Warga.' : 'Warga baru? Tambahkan dulu di Data Warga, namanya langsung muncul di sini.', kosong: store.db.warga.some((w) => w.status === 'Aktif') ? 'Semua warga wajib ronda sudah masuk regu.' : 'Belum ada warga aktif. Tambahkan dulu di menu Data Warga.' },
      { nama: 'grup', label: 'Group', tipe: 'select', opsi: grup.opsi }, { nama: 'catatan', label: 'Catatan (opsional)' }, { nama: 'is_ketua', label: 'Jadikan Ketua Group', tipe: 'cek' }].filter(Boolean),
    simpan(n) {
      const warga_id = tertaut ? a.warga_id : n.warga_id || null, w = store.db.warga.find((x) => x.id === warga_id);
      if (!a && !w) throw new Error('Pilih warga yang akan dimasukkan ke regu.');
      return kerjakan('simpan_anggota', { p: { id: a?.id, nama: tertaut ? a.nama : w?.nama || n.nama, grup: n.grup, catatan: n.catatan, is_ketua: n.is_ketua, warga_id } }, 'Anggota ronda tersimpan.');
    } });
}
const setDraf = (id, isi) => { const p = petugasMalam(store.db, v.malam).find((x) => x.anggota_id === id), d = v.draf[v.malam] ?? (v.draf[v.malam] = {}), baru = { status: p.status, catatan: p.catatan, ...d[id], ...isi }; if (baru.status === p.status && baru.catatan === p.catatan) delete d[id]; else d[id] = baru; };
const cari = (b) => store.db.anggota.find((a) => a.id === b.dataset.id);
function poster() {
  const db = store.db, aktif = jadwalAktif(db), lama = db.jadwal.length > 1 && hariIni() < aktif.mulai, habis = malamTerdekat(db, hariIni()) > akhirJadwal(db, aktif);
  return html`<div class="unduh-poster"><button class="tombol tombol-utama" data-act="posterPng">${ikon('image-down')}Unduh PNG (HD)</button><button class="tombol tombol-garis" data-act="posterPdf">${ikon('file-down')}Unduh PDF (Cetak)</button></div>
    ${lama && html`<div class="catatan catatan-poster">Poster ini berlaku mulai ${tglHari(jadwalAktif(db).mulai)}. Sebelum tanggal itu, ronda masih memakai susunan lama di tab Jadwal.</div>`}${habis && html`<div class="catatan catatan-poster">Periode poster ini berakhir ${tglHari(akhirJadwal(db, aktif))}. Jadwal berikutnya belum ditetapkan pengurus.</div>`}
    <div id="poster-aktif" class="bingkai-poster mx-auto max-w-[760px]" role="img" aria-label="Poster jadwal ronda. Isi yang sama ada di Daftar & Jadwal." style="height:${v.tinggi}px"></div>`;
}
const siapLapor = (t) => { if (adaDraf(t)) throw new Error('Simpan absensi dulu agar laporannya sesuai.'); return t; };
const absensiBerubah = () => [...Object.keys(v.draf), ...Object.keys(v.umum)].some(adaDraf);
/** Mengetik tidak menggambar ulang layar; hanya keterangan tombol simpan yang disegarkan. */
const segarkanInfo = () => { const b = document.getElementById('simpan-absen'); if (b) { b.disabled = !adaDraf(v.malam); document.getElementById('info-draf').textContent = infoDraf(v.malam); } };
/** Ronda dinonaktifkan: yang tampil hanya layar status, atau arsip baca saja bagi pengurus tertentu. */
const arsip = () => !rondaAktif(store.db);
const adaArsip = () => !!store.db.lintas.absensi_terakhir || store.db.jadwal[0].mulai < hariIni();
const TAB_ARSIP = { arsip: 'jadwal', 'arsip-absensi': 'absensi', 'arsip-kompensasi': 'kompensasi' };
function nonaktif(sub) {
  if (!TAB_ARSIP[sub] || !bolehArsipRonda() || !adaArsip()) return html`${kepala('Ronda')}<section class="kartu" id="ronda-nonaktif">${kosong('shield-off', 'Ronda Tidak Aktif', store.db.ronda.ronda_keterangan_nonaktif, bolehArsipRonda() && adaArsip() && html`<a href="#/ronda/arsip" class="tombol tombol-garis tombol-kecil mt-3">${ikon('archive')}Lihat Arsip Ronda Lama</a>`)}</section>`;
  return html`${kepala('Arsip Ronda Lama', 'Hanya bisa dibaca selama ronda dinonaktifkan.', html`<a href="#/ronda" class="tombol tombol-garis">${ikon('arrow-left')}Kembali</a>`)}${subTab('ronda', sub, [['arsip', 'Jadwal'], ['arsip-absensi', 'Absensi'], ['arsip-kompensasi', 'Kompensasi']])}${TAB[TAB_ARSIP[sub]]()}`;
}
const tabUtama = (aktif) => html`<nav class="tab-utama" aria-label="Tampilan ronda">${[['jadwal', 'Daftar & Jadwal', 'list'], ['poster', 'Poster Jadwal', 'image']].map(([k, l, i]) => html`<a href="#/ronda/${k}" ${(k === 'poster') === (aktif === 'poster') && html`aria-current="page"`}>${ikon(i)}${l}</a>`)}</nav>`;
const membuat = () => adalahAdmin() && rondaAktif(store.db) && location.hash.endsWith('/acak');
const TAB = { jadwal, absensi, kompensasi, anggota, rekap };
export default {
  belumSimpan: () => acak.belumSimpan() || absensiBerubah(),
  kotor: () => acak.kotor() || absensiBerubah(),
  render(sub) {
    if (membuat()) return acak.render(); if (arsip()) return nonaktif(sub);
    if (!TAB[sub] && sub !== 'poster') sub = TAB_ARSIP[sub] || 'jadwal'; const db = store.db, dekat = malamSorot(), hari = hariPada(db, dekat), regu = (jadwalPada(db, dekat) || jadwalAktif(db)).jumlah_regu;
    return html`${kepala(hari.length === 1 ? `Ronda ${malamHari(dekat).replace('m', 'M')}` : 'Ronda Warga', `${kapanRonda(hari).replace('s', 'S')} pukul 00.00 s/d ${jamTeks(db.ronda.ronda_jam_selesai)} WIB, bergilir Group A sampai ${HURUF[regu - 1]}.`, adalahAdmin() && html`<a href="#/ronda/acak" class="tombol tombol-hijau">${ikon('shuffle')}Buat / Acak Jadwal Baru</a>`)}${tabUtama(sub)}${sub === 'poster' ? poster() : html`${subTab('ronda', sub, [['jadwal', 'Jadwal'], ['absensi', 'Absensi'], ['kompensasi', 'Kompensasi', store.db.lintas.titip.length], ['anggota', 'Anggota'], ['rekap', 'Rekap Tahunan']])}${TAB[sub]()}`}`;
  },
  setelah(akar) {
    pantauJam(/^#\/?ronda(\/|$)/, membuat());
    if (membuat()) return acak.setelah(akar);
    const el = akar.querySelector('#poster-aktif');
    if (el) pasangPoster(el, posterAktif(store.db, hariIni())).then(() => { if (el.isConnected) v.tinggi = el.offsetHeight; }).catch((e) => toast(e.message, 'galat'));
  },
  ubah: { ...acak.ubah, malam(x) { v.malam = x; app.gambar(); }, tahunMalam(x) { const d = daftarMalam(); v.malam = d.find((t) => t.slice(0, 4) <= x) || akhirDari(d); app.gambar(); }, tahunUang(x) { v.tahunUang = x; app.gambar(); }, tahun(x) { v.tahun = x; app.gambar(); }, cariRekap(x) { v.cariRekap = x; app.gambar(); }, status(x, el) { setDraf(el.dataset.id, { status: x }); app.gambar(); }, catatan(x, el) { setDraf(el.dataset.id, { catatan: x }); segarkanInfo(); }, umum(x) { v.umum[v.malam] = x; segarkanInfo(); }, nama(x) { v.nama = x; } },
  aksi: { ...acak.aksi, ...aksiSusulan, ...aksiTunda((t) => { delete v.draf[t]; delete v.umum[t]; app.gambar(); }),
    posterPng: () => unduhPng(posterAktif(store.db, hariIni())), posterPdf: () => unduhPdf(posterAktif(store.db, hariIni())),
    geser(b) { v.geser += +b.dataset.n; app.gambar(); },
    lipatSelesai(b) { v.lipat = v.lipat === b.dataset.m ? '' : b.dataset.m; app.gambar(); },
    keAktif() { v.geser = Math.min(0, store.db.jadwal.length - 1 - halamanAwal(malamSorot())); app.gambar(); }, terima: terimaSetoran,
    semuaHadir() { for (const p of petugasMalam(store.db, v.malam)) if (!p.status && !v.draf[v.malam]?.[p.anggota_id]) setDraf(p.anggota_id, { status: 'Hadir' }); app.gambar(); },
    async simpanAbsen() {
      const m = v.malam, warga = !bolehAbsensi(), args = { p_tanggal: m, p_baris: drafSah(m).filter(([, x]) => x.status).map(([anggota_id, x]) => ({ anggota_id, ...x })) };
      if (umumBerubah(m)) args.p_catatan_umum = v.umum[m].trim();
      if (warga) { args.p_nama = v.nama.trim(); args.p_token = store.backend.token?.() ?? null; if (!/\p{L}.*\p{L}/u.test(args.p_nama)) { document.getElementById('nama-pencatat')?.focus(); throw new Error('Isi dulu Nama Pengisi / Pencatat, minimal 2 huruf.'); } }
      try { await kerjakan(warga ? 'simpan_absensi_ronda_warga' : 'simpan_absensi', args, 'Absensi ronda tersimpan.'); } catch (e) {
        // Warga lain mungkin baru saja mengisi: tampilkan isian terbaru, sisakan draf yang masih kosong.
        if (warga && /sudah/.test(e.message)) { await muatData().catch(() => {}); app.gambar(); } throw e;
      }
      delete v.draf[m]; delete v.umum[m]; app.gambar();
    },
    bukaAbsen(b) { v.malam = b.dataset.t; v.hari = hariIni(); app.pergi(arsip() ? 'ronda/arsip-absensi' : 'ronda/absensi'); },
    async pdfAbsen(b) { await muatTahun(b.dataset.t.slice(0, 4)); await pdfAbsensi(store.db, siapLapor(b.dataset.t)); },
    async waAbsen(b) { await muatTahun(b.dataset.t.slice(0, 4)); await salin(teksWA(store.db, siapLapor(b.dataset.t))); toast('Teks laporan disalin. Tempel di grup WhatsApp.'); },
    pdfRekap: () => pdfRekapRonda(store.db, v.tahun, malamTerdekat(store.db, hariIni()), hariIni()),
    async batalTerima(b) { const s = store.db.setoran.find((x) => x.id === b.dataset.id); if (await konfirmasi('Batalkan konfirmasi?', `${rp(s.nominal)} dari ${s.nama} dikeluarkan dari Kas Ronda dan kembali berstatus "${TITIP}".`, { ya: 'Batalkan konfirmasi', bahaya: true })) await kerjakan('batal_konfirmasi_setoran', { p_id: s.id }, 'Konfirmasi dibatalkan.'); },
    tambahAnggota: () => formAnggota(), ubahAnggota: (b) => formAnggota(cari(b)),
    async hapusAnggota(b) { const a = cari(b); if (await konfirmasi(`Keluarkan ${a.nama}?`, `${a.nama} tidak lagi dijadwalkan di Group ${a.grup}. Riwayat absensinya tetap tersimpan.`, { ya: 'Keluarkan', bahaya: true })) await kerjakan('hapus_anggota', { p_id: a.id }, `${a.nama} dikeluarkan dari Group ${a.grup}.`); },
  },
};
