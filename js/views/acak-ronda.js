// Pembuat & pengacak jadwal ronda (khusus Admin). Semua berjalan di draf; jadwal yang dilihat
// warga baru berubah setelah "Terapkan sebagai Jadwal Aktif". Haknya dijaga lagi di database.
import { html, ikon, tgl, tglHari, pukulWIB, HARI, uraiRumah, cocokWarga, labelAlamat, namaRumah } from '../lib/util.js?v=20261231-11';
import { kepala, konfirmasi, toast, sibuk } from '../lib/ui.js?v=20261231-11';
import { store, hariIni } from '../data/store.js?v=20261231-11';
import { app, kerjakan } from '../lib/app.js?v=20261231-11';
import { HURUF, JANGKAR_RONDA, daftarGrup, anggotaGrup, pesertaRonda, tanpaRumah as namaLepas, mulaiTersedia, slotRonda, slotMulai } from '../lib/logic.js?v=20261231-11';
import { MAKS_REGU, MIN_REGU, batasRegu, isiRegu, acakRegu, reguDariTarget, aturJumlah, rapikan, tukar, pindah, jadikanKetua } from '../lib/acak.js?v=20261231-11';
import { setelanPoster, pasangPoster, bacaLogo, rapiJabatan } from '../lib/poster.js?v=20261231-11';

const KUNCI = 'kb7c_draf_ronda', v = { draf: null, pilih: null, cari: '', buka: false, tinggi: 0, gagalSimpan: false };
const simpanDraf = () => { if (store.uji) return; try { localStorage.setItem(KUNCI, JSON.stringify(v.draf)); v.gagalSimpan = false; } catch { v.gagalSimpan = true; /* penyimpanan penuh atau diblokir: draf tetap ada selama halaman terbuka */ } };
const buangDraf = () => { v.draf = v.pilih = null; if (store.uji) return; try { localStorage.removeItem(KUNCI); } catch { /* abaikan */ } };

/** Pola hari dari Pengaturan Ronda. Mengacak jadwal selalu mengikuti pola ini. */
const hariAktif = () => store.db.ronda.ronda_hari_aktif;
const mingguan = () => hariAktif().length === 1;
/** Paling awal: pola yang tersimpan sudah berlaku. */
const mulaiMin = () => slotMulai(hariAktif(), store.db.ronda.ronda_berlaku_mulai > JANGKAR_RONDA ? store.db.ronda.ronda_berlaku_mulai : JANGKAR_RONDA);
function mulaiAwal() { const t = mulaiTersedia(store.db, hariAktif(), hariIni(), pukulWIB(), store.db.lintas.absensi_terakhir), m = mulaiMin(); return t < m ? m : t; }
function drafBaru() {
  const db = store.db, s = setelanPoster(db, hariIni()), regu = daftarGrup(db).map((g) => {
    const d = anggotaGrup(db, g).filter((a) => a.warga), k = d.find((a) => a.is_ketua); return { ketua: k?.warga.id || null, anggota: d.filter((a) => a !== k).map((a) => a.warga.id) }; });
  // Kota mengikuti pengaturan terakhir, tanggalnya hari ini.
  const kota = s.tempat_tanggal.split(',')[0].trim();
  return { mode: 'jumlah', jumlah: regu.length, target: 5, regu, wajib: {}, mulai: mulaiAwal(), setelan: { ...s, tempat_tanggal: s.tempat_tanggal && `${kota || 'Tangerang'}, ${tgl(hariIni())}` } };
}
const sahDraf = (d) => d && Array.isArray(d.regu) && d.regu.every((r) => Array.isArray(r?.anggota)) && d.setelan?.rt && d.setelan.keamanan && typeof d.setelan.aturan === 'string' && d.wajib && /^\d{4}-\d\d-\d\d$/.test(d.mulai);
const wajib = (w) => v.draf.wajib[w.id] ?? w.wajib_ronda;
const peserta = () => store.db.warga.filter((w) => pesertaRonda({ status: w.status, wajib_ronda: wajib(w) }));
/** Draf selalu dicocokkan dengan Data Warga terbaru: yang keluar dilepas, yang baru masuk antrean. */
function draf() {
  if (!v.draf) { let d = null; try { d = JSON.parse(localStorage.getItem(KUNCI)); } catch { /* rusak: buat baru */ } v.draf = sahDraf(d) ? d : drafBaru(); const t = v.draf.setelan, s = store.db.settings; t.rt.jabatan = rapiJabatan(t.rt.jabatan); if (!t.rt.nama) t.rt.nama = s.nama_ketua_rt || ''; if (!t.keamanan.nama) t.keamanan.nama = s.nama_ketua_ronda || ''; }
  const d = v.draf; for (const id of Object.keys(d.wajib)) if (!rumah(id)) delete d.wajib[id];
  const p = peserta();
  d.jumlah = d.mode === 'target' ? reguDariTarget(p.length, d.target) : batasRegu(d.jumlah, p.length);
  if (d.mulai < mulaiMin() || slotMulai(hariAktif(), d.mulai) !== d.mulai) d.mulai = mulaiAwal();   // pola hari berganti sejak draf dibuat
  d.regu = rapikan(aturJumlah(d.regu, d.jumlah), p.map((w) => w.id));
  if (v.pilih && !p.some((w) => w.id === v.pilih)) v.pilih = null;
  return d;
}
const ubahDraf = (isi) => { Object.assign(v.draf, isi); draf(); simpanDraf(); app.gambar(); };
const rumah = (id) => store.db.warga.find((w) => w.id === id);
const kode = (w) => { const r = uraiRumah(w.no_rumah); return r ? `${r.blok}/${r.nomor}` : ''; };
const sebut = (w) => namaRumah(w.nama, w.no_rumah);
const antrean = () => { const isi = new Set(v.draf.regu.flatMap(isiRegu)); return peserta().filter((w) => !isi.has(w.id)); };
const model = () => ({ mulai: v.draf.mulai, hari: hariAktif(), setelan: v.draf.setelan, regu: v.draf.regu.map((r) => isiRegu(r).map((id) => { const w = rumah(id); return { nama: w.nama, rumah: w.no_rumah, ketua: id === r.ketua }; })) });

const langkah = (n, judul, ket, isi) => html`<section class="kartu"><h2 class="flex items-center gap-2.5"><span class="nomor-langkah">${n}</span>${judul}</h2>${ket && html`<p class="text-[15px] text-slate-600 mt-1.5">${ket}</p>`}<div class="mt-3">${isi}</div></section>`;
const orang = (id, i, ketua) => { const w = rumah(id); return html`<button type="button" class="orang ${ketua && 'orang-ketua'}" data-act="pilihOrang" data-id="${id}" aria-pressed="${String(v.pilih === id)}"><span class="angka">${i && `${i}.`}</span><span class="min-w-0 break-words">${w.nama}${w.no_rumah && html` <small>${kode(w)}</small>`}</span>${ketua && html`<span class="ml-auto flex-none" title="Ketua, terkunci saat diacak">${ikon('lock', 'w-4 h-4')}</span>`}</button>`; };

function bagianPeserta(p) {
  const aktif = store.db.warga.filter((w) => w.status === 'Aktif'), luar = store.db.warga.length - aktif.length, bebas = aktif.length - p.length;
  const cocok = aktif.filter((w) => cocokWarga(w, v.cari));
  return html`<p><b class="text-navy text-lg">${p.length} peserta</b> dari ${aktif.length} rumah aktif${bebas ? `, ${bebas} bebas ronda` : ''}.${luar ? ` ${luar} rumah Kosong/Pindah otomatis tidak ikut.` : ''}</p>
    <button type="button" class="tombol tombol-garis tombol-kecil mt-3" data-act="bukaPeserta" aria-expanded="${String(v.buka)}">${ikon(v.buka ? 'chevron-up' : 'list-checks')}${v.buka ? 'Tutup daftar' : 'Atur wajib / bebas ronda'}</button>
    ${v.buka && html`<div class="mt-3"><input id="cari-peserta" type="search" class="isian" placeholder="Cari nama atau alamat" aria-label="Cari peserta" data-ketik="cariPeserta" value="${v.cari}"><div class="daftar-peserta" data-gulir="peserta">${cocok.map((w) => html`<label><input type="checkbox" id="ps-${w.id}" data-ubah="peserta" data-id="${w.id}" ${wajib(w) && html`checked`}><span class="min-w-0"><b>${w.nama}</b><small>${labelAlamat(w.no_rumah)}</small></span>${!wajib(w) && html`<span class="cap cap-emas ml-auto">Bebas Ronda</span>`}</label>`)}${!cocok.length && html`<p class="bantuan px-3 pb-2">Tidak ada yang cocok.</p>`}</div><p class="bantuan">Tercentang berarti wajib ronda. Perubahan ini disimpan ke Data Warga saat jadwal diterapkan.</p></div>`}`;
}
/** Jarak dua giliran satu grup, misalnya '15 hari sekali'. */
function giliran(n) { const k = hariAktif().length; return k === 7 ? `${n} hari sekali` : n % k ? `sekitar ${Math.round(n * 7 / k)} hari sekali` : `${n / k} minggu sekali`; }
function bagianJumlah(d, p) {
  const ukuran = Math.floor(p.length / d.jumlah), sisa = p.length % d.jumlah, target = d.mode === 'target', kolom = target ? 'target' : 'jumlah', nilai = target ? d.target : d.jumlah, maks = target ? 99 : batasRegu(MAKS_REGU, p.length), min = target ? 1 : MIN_REGU, kurang = p.length < d.jumlah;
  return html`<div class="pil-kategori" role="radiogroup" aria-label="Cara menentukan regu">${[['jumlah', 'Jumlah regu', 'Tentukan banyaknya regu'], ['target', 'Target orang per regu', 'Jumlah regu dihitung otomatis']].map(([k, l, s]) => html`<label><input type="radio" id="mode-${k}" name="mode-regu" value="${k}" data-ubah="mode" ${d.mode === k && html`checked`}><span><b>${l}</b><small>${s}</small></span></label>`)}</div>
    <div class="flex flex-wrap items-center gap-x-4 gap-y-2 mt-3"><div class="langkah-angka"><button type="button" class="tombol-ikon" data-act="tambahAngka" data-n="-1" aria-label="Kurangi">${ikon('minus')}</button><input id="angka-regu" class="isian angka" type="number" inputmode="numeric" min="${min}" max="${maks}" value="${nilai}" data-ubah="angka" aria-label="${target ? 'Target orang per regu' : 'Jumlah regu'}"><button type="button" class="tombol-ikon" data-act="tambahAngka" data-n="1" aria-label="Tambah">${ikon('plus')}</button></div>
    <p>${target ? 'orang per regu, jadi ' : ''}<b class="text-navy">${d.jumlah} regu (Group A${d.jumlah > 1 ? `–${HURUF[d.jumlah - 1]}` : ''})</b>, ${kurang ? html`<span class="text-red-700 font-semibold">melebihi jumlah peserta</span>` : `${ukuran}${sisa ? `–${ukuran + 1}` : ''} orang per regu`}</p></div>
    ${!kurang && html`<p class="catatan mt-3" id="ringkas-acak">${p.length} warga ÷ ${d.jumlah} grup = <b>${ukuran}${sisa ? `–${ukuran + 1}` : ''} orang/malam</b> · Giliran setiap <b>${giliran(d.jumlah)}</b>.</p>`}
    ${hariAktif().length === 7 && d.jumlah % 7 === 0 && html`<p class="catatan mt-2" id="catatan-tujuh">Dengan jumlah grup ini, hari ronda setiap grup akan selalu tetap. Pilih angka lain (misal 8 atau 15 grup) jika ingin hari bergeser otomatis.</p>`}
    <p class="bantuan">Minimal ${MIN_REGU} grup, maksimal ${batasRegu(MAKS_REGU, p.length)} grup untuk ${p.length} peserta. Pola hari ronda diatur di <a class="tautan" href="#/pengaturan">Pengaturan Ronda</a>.</p>`;
}
function bagianRegu(d, p) {
  const urut = [...p].sort((a, b) => a.nama.localeCompare(b.nama, 'id')), sisa = antrean(), letak = new Map(d.regu.flatMap((r, i) => isiRegu(r).map((id) => [id, i])));
  return html`<div class="flex flex-wrap gap-2 mb-3"><button type="button" class="tombol tombol-hijau" data-act="acak">${ikon('shuffle')}Acak Anggota</button></div>
    ${sisa.length ? html`<div class="siaga mb-3"><b>${sisa.length} peserta belum masuk regu.</b> Tekan Acak Anggota, atau klik namanya lalu pindahkan.<div class="flex flex-wrap gap-2 mt-2">${sisa.map((w) => html`<span class="bg-white rounded-[10px]">${orang(w.id, 0)}</span>`)}</div></div>` : ''}
    <div class="grid gap-3 sm:grid-cols-2">${d.regu.map((r, i) => { const n = isiRegu(r).length; return html`<section class="regu-draf"><header><h3>Group ${HURUF[i]}</h3><span>${n} orang</span></header>
      <div class="p-2.5"><label class="sr-only" for="ketua-${i}">Ketua Group ${HURUF[i]}</label><select id="ketua-${i}" class="isian !min-h-[42px] !text-[15px]" data-ubah="ketua" data-i="${i}"><option value="">Pilih Ketua</option>${urut.map((w) => html`<option value="${w.id}" ${w.id === r.ketua && html`selected`}>Ketua: ${sebut(w)}${letak.has(w.id) && letak.get(w.id) !== i ? `, Group ${HURUF[letak.get(w.id)]}` : ''}</option>`)}</select>
      <div class="mt-1.5">${r.ketua && orang(r.ketua, 1, true)}${r.anggota.map((id, k) => orang(id, k + 1 + !!r.ketua))}${!n && html`<p class="bantuan px-2">Belum ada anggota.</p>`}</div></div></section>`; })}</div>
    ${barPilih(d, letak)}`;
}
function barPilih(d, letak) {
  if (!v.pilih) return html`<p class="bantuan">Ketua terkunci dan tidak ikut diacak. Untuk menukar, klik satu nama lalu klik nama lain.</p>`;
  const w = rumah(v.pilih), i = letak.get(v.pilih);
  return html`<div class="bar-pilih" role="status"><p><b>${sebut(w)}</b>${i == null ? ', belum masuk regu' : `, Group ${HURUF[i]}`}. Klik nama lain untuk menukar posisi.</p><div class="flex flex-wrap gap-2 mt-2"><select id="pindah-ke" class="isian isian-kecil" data-ubah="pindah" aria-label="Pindahkan ke regu"><option value="">Pindah ke…</option>${d.regu.map((_, k) => k !== i && html`<option value="${k}">Group ${HURUF[k]}</option>`)}</select>
    ${i != null && d.regu[i].ketua !== v.pilih && html`<button type="button" class="tombol tombol-garis tombol-kecil" data-act="jadiKetua">${ikon('crown')}Jadikan Ketua</button>`}<button type="button" class="tombol tombol-garis tombol-kecil" data-act="bebaskan">${ikon('user-minus')}Bebas Ronda</button><button type="button" class="tombol tombol-garis tombol-kecil" data-act="batalPilih">Batal</button></div></div>`;
}
const isianPoster = (k, label, nilai, opsi = {}) => html`<div class="kolom ${opsi.lebar && 'penuh'}"><label for="ps-${k}">${label}</label>${opsi.baris ? html`<textarea id="ps-${k}" class="isian" rows="${opsi.baris}" maxlength="2000" data-ketik="poster" data-k="${k}">${nilai}</textarea>` : html`<input id="ps-${k}" class="isian" maxlength="80" value="${nilai}" data-ketik="poster" data-k="${k}">`}</div>`;
function bagianPoster(d) {
  const s = d.setelan, akhir = slotRonda(d.mulai, hariAktif(), d.jumlah - 1), hari = HARI[hariAktif()[0]];
  const ttd = (k, judul) => html`<fieldset class="border border-slate-200 rounded-xl p-3"><label class="kolom cek"><input type="checkbox" id="ps-${k}-aktif" data-ubah="ttd" data-k="${k}" ${s[k].aktif && html`checked`}><span>Tampilkan ${judul}</span></label>${s[k].aktif && html`<div class="grid gap-3 mt-1">${isianPoster(`${k}.header`, 'Header', s[k].header)}${isianPoster(`${k}.nama`, 'Nama', s[k].nama)}${isianPoster(`${k}.jabatan`, 'Jabatan', s[k].jabatan)}</div>`}</fieldset>`;
  return html`<div class="grid gap-4"><div class="kolom"><label for="mulai-ronda">${mingguan() ? `Malam ${hari} pertama (M1)` : 'Malam ronda pertama'}</label><input id="mulai-ronda" type="date" class="isian" min="${mulaiMin()}" step="${mingguan() ? 7 : 1}" value="${d.mulai}" data-ubah="mulai"><p class="bantuan">${tglHari(d.mulai)} pukul 00.00 sampai ${tgl(akhir)}, ${d.jumlah} ${mingguan() ? 'minggu' : 'malam'}.${mingguan() ? ` Tanggal selain ${hari} digeser ke ${hari} berikutnya.` : hariAktif().length < 7 ? ' Tanggal di luar hari ronda digeser ke hari ronda berikutnya.' : ''}</p></div>
    <div><p class="judul-kolom">Logo poster</p><div class="flex flex-wrap items-center gap-3"><img src="${s.logo || 'assets/logo-blok-c.png'}" alt="Logo poster" class="w-14 h-14 rounded-full object-contain bg-white border border-slate-200"><label class="tombol tombol-garis tombol-kecil" tabindex="0">${ikon('image-up')}Ganti Logo<input type="file" id="logo-poster" accept="image/png,image/jpeg,image/webp,image/svg+xml" class="sr-only" data-ubah="logo"></label>${s.logo && html`<button type="button" class="tombol tombol-garis tombol-kecil" data-act="logoAwal">${ikon('undo-2')}Kembalikan ke Logo Default</button>`}</div></div>
    ${isianPoster('aturan', 'Isi NOTE / ATURAN RONDA', s.aturan, { baris: 7 })}${store.db.kompensasi_siap && html`<p class="bantuan !-mt-2">Empat poin kompensasi selalu ada di poster dan nominalnya mengikuti tarif di Pengaturan.</p>`}${isianPoster('tempat_tanggal', 'Kota dan tanggal tanda tangan', s.tempat_tanggal)}
    <div class="grid gap-3 sm:grid-cols-2">${ttd('rt', 'Ketua RT')}${ttd('keamanan', 'Keamanan')}</div>
    <div><button type="button" class="tombol tombol-garis" data-act="simpanPoster">${ikon('save')}Simpan tampilan poster saja</button><p class="bantuan">Logo, aturan, dan tanda tangan langsung berlaku di poster aktif tanpa mengubah regu.</p></div></div>`;
}
/** Anggota aktif yang belum terhubung ke Data Warga; mereka tidak bisa ikut jadwal baru. */
const tanpaRumah = () => namaLepas(store.db);
/** Peserta yang Blok/No. Rumah-nya belum diisi; jadwal baru ditolak selama masih ada. */
const tanpaAlamat = () => peserta().filter((w) => !w.no_rumah);

let tunda; const segarkan = () => { clearTimeout(tunda); tunda = setTimeout(() => { const el = document.getElementById('pratinjau-draf'); if (el && v.draf) pasangPoster(el, model()); }, 250); };
const keHariRonda = (t) => { const m = mulaiMin(); return t < m ? m : slotMulai(hariAktif(), t); };

export default {
  kotor: () => !!v.draf,
  // Draf tersimpan di perangkat dan kembali setelah dimuat ulang, kecuali penyimpanannya gagal.
  belumSimpan: () => !!v.draf && v.gagalSimpan,
  render() {
    const d = draf(), p = peserta(), lepas = tanpaRumah(), polos = tanpaAlamat();
    return html`${kepala('Buat / Acak Jadwal Ronda', 'Mode draf. Jadwal yang dilihat warga tidak berubah sampai Anda menerapkannya.', html`<a href="#/ronda/jadwal" class="tombol tombol-garis">${ikon('arrow-left')}Kembali ke Ronda</a>`)}
      ${!store.db.ronda_siap && html`<div class="siaga mb-3"><b>Database belum diperbarui.</b> Draf bisa dicoba, tetapi belum bisa diterapkan sebelum <b>migrasi-jadwal-ronda.sql</b> dijalankan di SQL Editor Supabase.</div>`}
      ${lepas.length > 0 && html`<div class="siaga mb-3"><b>${lepas.length} anggota lama belum ada di Data Warga</b> dan akan keluar dari jadwal baru: ${lepas.map((a) => a.nama).join(', ')}. Tambahkan rumahnya di <a class="tautan" href="#/warga">Data Warga</a> lebih dulu supaya ikut diacak.</div>`}
      ${polos.length > 0 && html`<div class="siaga mb-3" id="tanpa-alamat"><b>${polos.length} peserta belum punya Blok/No. Rumah:</b> ${polos.map((w) => w.nama).join(', ')}. Lengkapi dulu di <a class="tautan" href="#/warga">Data Warga</a>; jadwal belum bisa diterapkan.</div>`}
      <div class="tata-acak"><div class="grid gap-3 min-w-0">
        ${langkah(1, 'Peserta', '', bagianPeserta(p))}${p.length ? html`${langkah(2, 'Jumlah regu', '', bagianJumlah(d, p))}${langkah(3, 'Ketua dan anggota', '', bagianRegu(d, p))}` : ''}${langkah(4, 'Periode dan tampilan poster', '', bagianPoster(d))}
      </div><aside class="kartu"><h2 class="mb-3">Pratinjau poster draf</h2><div id="pratinjau-draf" class="bingkai-poster" style="height:${v.tinggi}px"></div></aside></div>
      <div class="bar-terap"><button type="button" class="tombol tombol-utama" data-act="terapkan" ${p.length < MIN_REGU && html`disabled`}>${ikon('check-check')}Terapkan sebagai Jadwal Aktif</button><button type="button" class="tombol tombol-garis" data-act="buangDraf">Buang draf</button></div>`;
  },
  setelah(akar) {
    const el = akar.querySelector('#pratinjau-draf');
    if (el) pasangPoster(el, model()).then(() => { if (el.isConnected) v.tinggi = el.offsetHeight; }).catch((e) => toast(e.message, 'galat'));
  },
  ubah: {
    cariPeserta(x) { v.cari = x; app.gambar(); },
    peserta(_, el) { const w = rumah(el.dataset.id), isi = { ...v.draf.wajib }; if (el.checked === w.wajib_ronda) delete isi[w.id]; else isi[w.id] = el.checked; ubahDraf({ wajib: isi }); },
    mode(x) { const isi = { mode: x }; if (x === 'target') isi.target = Math.max(1, Math.round(peserta().length / v.draf.jumlah)); ubahDraf(isi); },
    // Isian angka berubah tepat saat tombol lain mulai ditekan. Layar digambar ulang sesudahnya supaya ketukan itu tidak hilang.
    angka(x) { aturAngka(Number(x), true); },
    ketua(x, el) { ubahDraf({ regu: jadikanKetua(v.draf.regu, +el.dataset.i, x || null) }); },
    // Pilihan ini ikut hilang setelah dipakai: menu bawaan HP ditutup dulu, baru elemennya dilepas di luar event change.
    pindah(x, el) { const id = v.pilih; if (x === '' || !id) return; el.blur(); setTimeout(() => { if (v.pilih !== id || !el.isConnected) return; v.pilih = null; ubahDraf({ regu: pindah(v.draf.regu, id, +x) }); }); },
    mulai(x) { ubahDraf({ mulai: x ? keHariRonda(x) : v.draf.mulai }); },
    poster(x, el) { const [a, b] = el.dataset.k.split('.'), s = v.draf.setelan; if (b) s[a][b] = x; else s[a] = x; simpanDraf(); segarkan(); },
    ttd(_, el) { v.draf.setelan[el.dataset.k].aktif = el.checked; ubahDraf({}); },
    async logo(_, el) { const f = el.files[0]; if (!f) return; await sibuk(el.parentElement, async () => { v.draf.setelan.logo = await bacaLogo(f); ubahDraf({}); }); el.value = ''; },
  },
  aksi: {
    bukaPeserta() { v.buka = !v.buka; app.gambar(); },
    tambahAngka(b) { aturAngka((v.draf.mode === 'target' ? v.draf.target : v.draf.jumlah) + +b.dataset.n); },
    acak() { v.pilih = null; ubahDraf({ regu: acakRegu(v.draf.regu, peserta().map((w) => w.id)) }); toast('Anggota diacak. Ketua tetap di regunya.'); },
    pilihOrang(b) {
      const id = b.dataset.id, a = v.pilih; if (!a || a === id) { v.pilih = a ? null : id; return app.gambar(); }
      v.pilih = null; const x = rumah(a), y = rumah(id), di = new Set(v.draf.regu.flatMap(isiRegu));
      if (!di.has(a) && !di.has(id)) { v.pilih = id; return app.gambar(); }
      ubahDraf({ regu: tukar(v.draf.regu, a, id) }); toast(`${x.nama} dan ${y.nama} bertukar posisi.`);
    },
    jadiKetua() { const id = v.pilih, i = v.draf.regu.findIndex((r) => isiRegu(r).includes(id)); v.pilih = null; ubahDraf({ regu: jadikanKetua(v.draf.regu, i, id) }); },
    bebaskan() { const w = rumah(v.pilih), isi = { ...v.draf.wajib }; if (w.wajib_ronda) isi[w.id] = false; else delete isi[w.id]; v.pilih = null; ubahDraf({ wajib: isi }); toast(`${w.nama} dikeluarkan dari peserta draf.`); },
    batalPilih() { v.pilih = null; app.gambar(); },
    logoAwal() { v.draf.setelan.logo = ''; ubahDraf({}); },
    async simpanPoster() { await kerjakan('simpan_poster_ronda', { p: v.draf.setelan }, 'Tampilan poster tersimpan.'); },
    async buangDraf() { if (await konfirmasi('Buang draf?', 'Susunan di draf ini hilang dan kembali mengikuti jadwal aktif. Jadwal aktif tidak berubah.', { ya: 'Buang draf', bahaya: true })) { buangDraf(); app.gambar(); } },
    async terapkan() {
      const d = draf(), db = store.db, sisa = antrean().length, kosong = d.regu.findIndex((r) => !isiRegu(r).length), tanpaKetua = d.regu.flatMap((r, i) => r.ketua ? [] : [HURUF[i]]);
      if (sisa) throw new Error(`${sisa} peserta belum masuk regu. Tekan Acak Anggota, pindahkan manual, atau hapus centangnya.`);
      if (kosong >= 0) throw new Error(`Group ${HURUF[kosong]} belum punya anggota.`);
      const polos = tanpaAlamat(); if (polos.length) throw new Error(`Blok/No. Rumah belum diisi: ${polos.map((w) => w.nama).join(', ')}. Lengkapi dulu di Data Warga.`);
      const absen = db.lintas.absensi_terakhir;
      if (absen && absen >= d.mulai) throw new Error(`Absensi ronda ${tgl(absen)} sudah diisi. Pilih tanggal mulai setelahnya.`);
      const pesan = [`${peserta().length} orang dalam ${d.jumlah} regu, mulai ${tglHari(d.mulai)}. Jadwal, poster, dan Group Ronda di Data Warga langsung berganti.`, tanpaKetua.length && `Group ${tanpaKetua.join(', ')} belum punya Ketua.`, tanpaRumah().length && `${tanpaRumah().length} anggota yang belum ada di Data Warga keluar dari jadwal.`].filter(Boolean).join(' ');
      if (!await konfirmasi('Terapkan jadwal baru?', pesan, { ya: 'Terapkan' })) return;
      await kerjakan('terapkan_jadwal_ronda', { p: { mulai: d.mulai, regu: d.regu, wajib: d.wajib, poster: d.setelan } }, 'Jadwal ronda baru sudah aktif.');
      buangDraf(); app.pergi('ronda/poster');
    },
  },
};
function aturAngka(n, nanti) {
  const target = v.draf.mode === 'target', baru = target ? Math.min(99, Math.max(1, Math.round(n) || 1)) : batasRegu(Math.round(n) || MIN_REGU, peserta().length), isi = target ? { target: baru } : { jumlah: baru };
  if (!nanti) return ubahDraf(isi); Object.assign(v.draf, isi); draf(); simpanDraf(); setTimeout(() => { if (v.draf && location.hash.endsWith('/acak')) app.gambar(); }, 300);
}
