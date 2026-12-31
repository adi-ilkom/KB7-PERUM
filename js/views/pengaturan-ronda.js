// Pengaturan Ronda di menu Pengaturan: sakelar aktif/nonaktif (Master Admin), lalu pola hari dan jam (Master Admin dan RT).
// Mengacak anggota tetap di halaman Ronda. Semua aturan di sini diperiksa lagi oleh server.
import { html, ikon, tgl, tglHari, pukulWIB, HARI } from '../lib/util.js?v=20261231-12';
import { konfirmasi } from '../lib/ui.js?v=20261231-12';
import { store, hariIni, adalahAdmin, bolehAturRonda } from '../data/store.js?v=20261231-12';
import { app, kerjakan } from '../lib/app.js?v=20261231-12';
import { rondaAktif, jamTeks, jadwalAktif, malamBerikut, mulaiTersedia, slotMulai, kapanRonda, sebabLibur, tanpaRumah } from '../lib/logic.js?v=20261231-12';
import { cariAkhir } from '../lib/lawas.js?v=20261231-12';

const MAKS_KET = 150, SEMUA = [0, 1, 2, 3, 4, 5, 6], URUT = [1, 2, 3, 4, 5, 6, 0];
const POLA = [['mingguan', 'Mingguan', 'Satu malam setiap minggu'], ['harian', 'Harian', 'Setiap malam, 7 hari'], ['custom', 'Custom', 'Pilih 2 sampai 6 malam']];
const siap = () => !store.backend.online || store.db.atur_ronda_siap;
/** 'Minggu dini hari / malam Minggu': pukul 00.00 selalu masuk tanggal hari itu. */
const labelHari = (h) => `${HARI[h]} dini hari / malam ${HARI[h]}`;
let draf = {};   // isian yang belum disimpan: { aktif, ket, selesai, batas, pola, hari, mulai }
const simpanan = () => { const r = store.db.ronda; return { aktif: r.ronda_aktif, ket: r.ronda_keterangan_nonaktif, selesai: r.ronda_jam_selesai, batas: r.ronda_batas_absen, pola: r.ronda_pola, hari: r.ronda_hari_aktif }; };
const isian = () => ({ ...simpanan(), ...draf });
const beda = (...k) => { const s = simpanan(), d = isian(); return k.some((x) => String(d[x]) !== String(s[x])); };
export const rondaBelumSimpan = () => !!store.db && Object.keys(draf).length > 0 && beda('aktif', 'ket', 'selesai', 'batas', 'pola', 'hari');
/** Meninggalkan Pengaturan membatalkan isian yang belum disimpan, sama seperti kartu lain. */
export const lepasRonda = () => { draf = {}; };
const buang = (...k) => k.forEach((x) => delete draf[x]);
const ubah = (isi) => { Object.assign(draf, isi); app.gambar(); };

const hariSah = (d) => d.pola === 'harian' || (d.pola === 'mingguan' ? d.hari.length === 1 : d.hari.length >= 2 && d.hari.length <= 6);
const mulaiMin = (hari) => mulaiTersedia(store.db, hari, hariIni(), pukulWIB(), store.db.lintas.absensi_terakhir);
/** Tanggal mulai yang tampil: pilihan pengurus bila masih sah, selain itu hari ronda pertama yang tersedia. */
const mulaiPola = (d) => { const m = mulaiMin(d.hari); return !d.mulai || d.mulai < m ? m : slotMulai(d.hari, d.mulai); };
const opsi = (daftar, nilai) => daftar.map((n) => html`<option value="${n}" ${n === nilai && html`selected`}>${jamTeks(n)} WIB</option>`);
const rentang = (a, z) => Array.from({ length: z - a + 1 }, (_, i) => a + i);

function bagianStatus(d) {
  const mati = !store.db.ronda.ronda_aktif;
  return html`<form class="atur-ronda" data-kirim="simpanStatusRonda" novalidate><h3>Status Ronda</h3>
    <label class="kolom cek"><input type="checkbox" class="sakelar" role="switch" id="ronda-aktif" data-ubah="rondaAktif" ${d.aktif && html`checked`}><span>${d.aktif ? 'Ronda aktif' : 'Ronda nonaktif'}</span></label>
    <div class="kolom"><label for="ronda-ket">Keterangan saat nonaktif (opsional)</label><textarea id="ronda-ket" class="isian" rows="2" maxlength="${MAKS_KET}" data-ketik="rondaKet" placeholder="Saat ini tidak ada jadwal ronda warga.">${d.ket}</textarea><p class="bantuan">Dibaca warga di halaman Ronda selama ronda dinonaktifkan.</p></div>
    ${mati && html`<p class="catatan">Ronda sedang dinonaktifkan. Saat diaktifkan kembali, malam selama nonaktif tidak dihitung sebagai jadwal, bolos, maupun kompensasi.</p>`}
    <button type="submit" id="simpan-status-ronda" class="tombol tombol-utama justify-self-start" ${(!siap() || !beda('aktif', 'ket')) && html`disabled`}>${ikon('check')}Simpan Status</button></form>`;
}
function bagianJam(d, kunci) {
  return html`<form class="atur-ronda" data-kirim="simpanJamRonda" novalidate><h3>Waktu Ronda</h3><p class="bantuan !mt-0">Langsung berlaku setelah disimpan. Tanggal jadwal dan anggota grup tidak berubah.</p><fieldset ${kunci && html`disabled`}>
    <div class="jam-ronda"><div class="kolom"><p class="judul-kolom">Jam Mulai</p><p class="jam-kunci">${ikon('lock', 'w-4 h-4')}00.00 WIB</p></div>
      <div class="kolom"><label for="jam-selesai">Jam Selesai</label><select id="jam-selesai" class="isian" data-ubah="rondaSelesai">${opsi(rentang(3, 6), d.selesai)}</select></div>
      <div class="kolom"><label for="batas-absen">Batas Absensi</label><select id="batas-absen" class="isian" data-ubah="rondaBatas" aria-describedby="ket-batas">${opsi(rentang(d.selesai + 2, 18), d.batas)}</select><p class="bantuan" id="ket-batas">Sebaiknya beri jeda 3–5 jam setelah ronda selesai (misalnya pukul 09.00) untuk mengantisipasi petugas yang baru sempat mengisi absensi di pagi hari.</p></div></div>
    <p class="bantuan">Jam mulai dikunci pukul 00.00 supaya satu jadwal selalu berada dalam satu tanggal kalender.</p>
    <button type="submit" id="simpan-jam-ronda" class="tombol tombol-utama mt-3" ${(!siap() || !beda('selesai', 'batas')) && html`disabled`}>${ikon('check')}Simpan Jam</button></fieldset></form>`;
}
function bagianPola(d, kunci) {
  const db = store.db, sah = hariSah(d), ganti = beda('pola', 'hari'), habis = !malamBerikut(db, hariIni()), perlu = sah && !kunci && (ganti || habis), mulai = perlu && mulaiPola(d);
  const libur = cariAkhir(db.jadwal.flatMap((j) => j.libur), (l) => l.tanggal >= hariIni()), buang = perlu && db.jadwal.filter((j) => j.mulai >= mulai), lepas = perlu ? tanpaRumah(db) : [];
  return html`<form class="atur-ronda" data-kirim="simpanPolaRonda" novalidate><h3>Pola Hari Ronda</h3><fieldset ${kunci && html`disabled`}>
    <div class="pil-kategori pil-pola" role="radiogroup" aria-label="Pola hari ronda">${POLA.map(([k, l, s]) => html`<label><input type="radio" id="pola-${k}" name="pola-ronda" value="${k}" data-ubah="rondaPola" ${d.pola === k && html`checked`}><span><b>${l}</b><small>${s}</small></span></label>`)}</div>
    <p class="judul-kolom mt-4">${d.pola === 'mingguan' ? 'Pilih 1 malam' : d.pola === 'harian' ? 'Semua malam aktif' : `Pilih 2 sampai 6 malam (${d.hari.length} dipilih)`}</p>
    <div class="pil-kategori pil-hari">${URUT.map((h) => html`<label><input type="${d.pola === 'mingguan' ? 'radio' : 'checkbox'}" id="hari-${d.pola === 'mingguan' ? 'r' : 'c'}-${h}" name="hari-ronda" value="${h}" data-ubah="rondaHari" ${d.hari.includes(h) && html`checked`} ${d.pola === 'harian' && html`disabled`}><span><b>${labelHari(h)}</b></span></label>`)}</div>
    <p class="bantuan">Contoh: ronda malam Minggu dimulai pukul 00.00 saat tanggal sudah berganti ke hari Minggu.</p>
    ${!sah && html`<p class="galat" role="alert">Pola Custom harus 2 sampai 6 malam. Untuk 7 malam pilih Harian.</p>`}
    ${perlu ? html`<div class="kolom mt-4"><label for="pola-mulai">Tanggal Mulai Berlaku</label><input id="pola-mulai" type="date" class="isian" min="${mulaiMin(d.hari)}" value="${mulai}" data-ubah="rondaMulai"><p class="bantuan">${tglHari(mulai)}. Tanggal di luar hari ronda digeser ke hari ronda berikutnya.</p></div>
      <div class="catatan mt-3">Putaran baru mulai dari Group A dengan ${jadwalAktif(db).jumlah_regu} grup dan anggota yang sama, ${kapanRonda(d.hari)}. Riwayat sebelum ${tgl(mulai)} tidak berubah.${buang.length > 0 && ` Jadwal yang direncanakan mulai ${buang.map((j) => tgl(j.mulai)).join(', ')} digantikan.`}${libur && ` Tanggalnya dihitung setelah malam yang ditiadakan pada ${tgl(libur.tanggal)} (${sebabLibur(libur)}).`}</div>${lepas.length > 0 && html`<div class="siaga mt-3" id="pola-nama-lama"><b>Putaran baru masih membawa ${lepas.length} nama lama yang belum ada di Data Warga:</b> ${lepas.map((a) => a.nama).join(', ')}. Hubungkan dulu di <a class="tautan" href="#/ronda/anggota">Ronda, tab Anggota</a> supaya blok rumahnya tampil.</div>`}` : !kunci && sah && html`<p class="bantuan">Pola ini sedang berlaku.</p>`}
    <button type="submit" id="simpan-pola-ronda" class="tombol tombol-utama mt-3" ${(!siap() || !perlu) && html`disabled`}>${ikon('calendar-check')}${habis && !ganti ? 'Mulai Siklus Baru' : 'Terapkan Pola'}</button></fieldset></form>`;
}
export function kartuRonda() {
  if (!bolehAturRonda() && !adalahAdmin()) return '';
  const d = isian(), kunci = !rondaAktif(store.db);
  return html`<section class="kartu lg:col-span-2" id="kartu-atur-ronda"><h2>Pengaturan Ronda</h2><p class="text-[15px] text-slate-600 mt-1">Hari dan jam ronda. Mengacak anggota grup tetap di halaman Ronda.</p>
    ${!siap() && html`<div class="siaga mt-3"><b>Database belum diperbarui.</b> Pengaturan ini belum bisa disimpan sebelum <span class="break-all">migrasi-pengaturan-ronda.sql</span> dijalankan di SQL Editor Supabase. Jadwal ronda tetap berjalan seperti biasa.</div>`}
    ${adalahAdmin() ? bagianStatus(d) : kunci && html`<div class="absen-kunci mt-3" id="ronda-terkunci">${ikon('lock', 'w-5 h-5')}<span><b>Fitur ronda sedang dinonaktifkan oleh Master Admin.</b> Pola dan jam bisa diatur lagi setelah ronda diaktifkan kembali.</span></div>`}
    ${bagianJam(d, kunci)}${bagianPola(d, kunci)}</section>`;
}
export const ubahRonda = {
  rondaAktif: (_, el) => ubah({ aktif: el.checked }),
  rondaKet(x) { draf.ket = x; const b = document.getElementById('simpan-status-ronda'); if (b) b.disabled = !siap() || !beda('aktif', 'ket'); },
  rondaSelesai: (x) => ubah({ selesai: +x, batas: Math.max(+x + 2, isian().batas) }),
  rondaBatas: (x) => ubah({ batas: +x }),
  rondaPola(x) {
    const s = simpanan(), lama = isian().hari; buang('mulai');
    ubah({ pola: x, hari: x === s.pola ? s.hari : x === 'harian' ? SEMUA : x === 'mingguan' ? [lama.length < 7 ? lama[0] ?? 0 : 0] : lama.length > 1 && lama.length < 7 ? lama : lama.length === 1 ? lama : [0, 6] });
  },
  rondaHari(x, el) { const d = isian(), h = +x; ubah({ hari: d.pola === 'mingguan' ? [h] : SEMUA.filter((i) => i === h ? el.checked : d.hari.includes(i)) }); },
  rondaMulai: (x) => ubah({ mulai: x }),
};
export const aksiRonda = {
  async simpanStatusRonda() {
    const d = isian(), s = simpanan(), ket = d.ket.trim().replace(/\s+/g, ' '), titip = store.db.lintas.titip.length;
    if (s.aktif && !d.aktif && !await konfirmasi('Nonaktifkan ronda?', `Seluruh jadwal, absensi, dan kompensasi lama dibekukan sebagai arsip (tidak dihapus). Selama dinonaktifkan tidak ada jadwal, absensi, atau kompensasi baru.${titip ? ` Ada ${titip} setoran kompensasi yang belum dikonfirmasi Bendahara; sebaiknya dikonfirmasi dulu.` : ''}`, { ya: 'Nonaktifkan Ronda', bahaya: true })) return;
    await kerjakan('atur_status_ronda', { p_aktif: d.aktif, p_keterangan: ket }, d.aktif === s.aktif ? 'Keterangan tersimpan.' : d.aktif ? 'Ronda diaktifkan kembali.' : 'Ronda dinonaktifkan. Data lama tersimpan sebagai arsip.');
    draf = {}; app.gambar();
  },
  async simpanJamRonda() {
    const d = isian(); await kerjakan('simpan_jam_ronda', { p_selesai: d.selesai, p_batas: d.batas }, `Jam ronda tersimpan: 00.00–${jamTeks(d.selesai)} WIB, absensi sampai ${jamTeks(d.batas)} WIB.`);
    buang('selesai', 'batas'); app.gambar();
  },
  async simpanPolaRonda() {
    const d = isian(); if (!hariSah(d)) throw new Error('Pilih hari ronda sesuai polanya dulu.'); const mulai = mulaiPola(d);
    if (!await konfirmasi('Terapkan pola hari ronda?', `Mulai ${tglHari(mulai)}, ronda berjalan ${kapanRonda(d.hari)} dari Group A dengan anggota grup yang sama. Jadwal sebelum tanggal itu tetap seperti semula.`, { ya: 'Terapkan Pola' })) return;
    await kerjakan('simpan_pola_ronda', { p_pola: d.pola, p_hari: d.hari, p_mulai: mulai }, `Pola ronda berlaku mulai ${tgl(mulai)}.`);
    buang('pola', 'hari', 'mulai'); app.gambar();
  },
};
