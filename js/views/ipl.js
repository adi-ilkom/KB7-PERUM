import { html, ikon, rp, tgl, dua, namaBulan, bulanPendek, BULAN_PENDEK, rangkumBulan, capWaktu, tambahBulan, bulanDari, linkWA, alamat, labelAlamat, alamatNama, sebutWarga, cocokWarga } from '../lib/util.js?v=20261231-12';
import { kepala, subTab, kosong, pilih, cariKotak, dialog, formulir, toast, sibuk, kolom, adalahKontrak, capKontrak } from '../lib/ui.js?v=20261231-12';
import { rincianIpl, aksiRincian } from './rincian-ipl.js?v=20261231-12';
import { store, hariIni, bolehKeuangan, bolehKuning, kuningSiap, muatTahun } from '../data/store.js?v=20261231-12';
import { app, kerjakan, tanggalInput, batasDepan, bulanKini, tahunAda, daftarTahun, perluTahun } from '../lib/app.js?v=20261231-12';
import { mulaiTagih, statusIpl, iplDari, kuningDari, sudahLunas, tunggakan, wajibIpl, rekapIpl, terkunci, tarifIpl, jumlahTarif, awalCatat } from '../lib/logic.js?v=20261231-12';
import { pdfKuitansi, pdfLaporanBulanan } from '../lib/pdf.js?v=20261231-12';

const v = { tahun: null, cari: '', saring: '' };
const TANDA = { lunas: '✓', menunggak: '!', belum: '·', kuning: 'i', netral: '–' }, NAMA = { lunas: 'Lunas', menunggak: 'Menunggak', belum: 'Belum jatuh tempo', kuning: 'Tidak wajib IPL', netral: 'Tidak wajib IPL' };
const LEGENDA = { ...NAMA, kuning: 'Tidak wajib IPL (klik info)', netral: 'Kosong / pindah / belum wajib' };
/** Tanda – hanya dipakai selama migrasi-ipl-tidak-wajib.sql belum dijalankan. */
const legenda = () => Object.keys(TANDA).filter((k) => k !== (kuningSiap() ? 'netral' : 'kuning'));
const cocok = (w) => cocokWarga(w, v.cari);
const cari = () => cariKotak('cari-ipl', v.cari);

function matriks() {
  const db = store.db, h = hariIni(), th = v.tahun = tahunAda('ipl', v.tahun), bulan = Array.from({ length: 12 }, (_, i) => `${th}-${dua(i + 1)}`), kini = bulanDari(h), tunggu = perluTahun(th);
  const daftar = db.warga.filter((w) => cocok(w) && (!v.saring || (v.saring === 'menunggak') === (tunggakan(db, w, h).length > 0) && (kuningSiap() || w.status === 'Aktif')));
  return html`<div class="saringan">${cari()}${pilih('tahun-ipl', 'tahun', th, daftarTahun('ipl').map((t) => [t, t]), 'Pilih tahun')}${pilih('saring-ipl', 'saring', v.saring, [['', 'Semua rumah'], ['menunggak', 'Yang menunggak'], ['lancar', 'Tanpa tunggakan']], 'Saring status')}</div>
    <div class="legenda">${legenda().map((k) => html`<span><span class="sel sel-${k}">${TANDA[k]}</span>${LEGENDA[k]}</span>`)}</div>
    ${tunggu || html`<div class="kartu kartu-rapat">${daftar.length ? html`<div class="gulir" data-gulir="matriks"><table class="matriks"><thead><tr><th class="tetap">Rumah</th>${bulan.map((b, i) => html`<th class="${b === kini && 'kini'}">${BULAN_PENDEK[i]}</th>`)}${bolehKeuangan() && html`<th></th>`}</tr></thead>
      <tbody>${daftar.map((w) => html`<tr class="${adalahKontrak(w) && 'kontrak'}"><th scope="row" class="tetap"><span class="block text-navy font-bold ${w.no_rumah ? 'whitespace-nowrap' : 'break-words'}">${sebutWarga(w)}</span><span class="block text-[13px] font-medium text-slate-600 truncate">${w.status !== 'Aktif' ? w.status : w.no_rumah ? w.nama : labelAlamat('')}</span>${capKontrak(w)}</th>${bulan.map((b) => { const s = statusIpl(db, w, b, h), aktif = s === 'lunas' || s === 'kuning' || (s !== 'netral' && (bolehKeuangan() || bolehKuning())), nama = `${sebutWarga(w)} ${namaBulan(b)}: ${NAMA[s]}`; return html`<td class="${b === kini && 'kini'}">${aktif ? html`<button class="sel sel-${s}" data-act="sel" data-id="${w.id}" data-bulan="${b}" aria-label="${nama}" title="${nama}">${TANDA[s]}</button>` : html`<span class="sel sel-${s}" title="${nama}" aria-label="${nama}" role="img">${TANDA[s]}</span>`}</td>`; })}${bolehKeuangan() && html`<td class="pr-3 pl-2">${(kuningSiap() || w.status === 'Aktif') && html`<button class="tombol tombol-garis tombol-kecil" data-act="bayar" data-id="${w.id}">Bayar</button>`}</td>`}</tr>`)}</tbody></table></div>` : kosong('search-x', 'Tidak ada rumah yang cocok', db.warga.length ? 'Ubah kata pencarian atau saringannya.' : 'Tambahkan data rumah lebih dulu di menu Data Warga.')}</div>`}`;
}
function tagihan() {
  const db = store.db, b = bulanKini(), h = hariIni(), r = rekapIpl(db, b, h), daftar = [...r.menunggak, ...r.belum].filter(cocok);
  return html`<div class="saringan">${cari()}</div><p class="ket-tagihan">${r.menunggak.length + r.belum.length} dari ${r.wajib} rumah belum membayar IPL ${namaBulan(b)}.</p>
    <div class="kartu kartu-rapat">${daftar.length ? html`<div class="daftar">${daftar.map((w) => { const t = tunggakan(db, w, h); return html`<div class="flex-wrap ${adalahKontrak(w) && 'kontrak'}"><div class="flex-1 min-w-[160px]"><p class="font-semibold">${w.nama || 'Tidak berpenghuni'} ${capKontrak(w)}</p><p class="text-sm font-semibold text-navy">${labelAlamat(w.no_rumah)}</p><p class="text-sm">${t.length ? html`<span class="text-red-700 font-semibold">Menunggak ${rangkumBulan(t)}, ${rp(jumlahTarif(db, t).total)}</span>` : html`<span class="text-slate-600">Belum jatuh tempo</span>`}</p></div>${bolehKeuangan() && html`<button class="tombol tombol-garis tombol-kecil" data-act="bayar" data-id="${w.id}">Rapel</button><button class="tombol tombol-hijau tombol-kecil" data-act="lunas" data-id="${w.id}">${ikon('check')}Tandai Lunas</button>`}</div>`; })}</div>` : kosong('party-popper', v.cari ? 'Tidak ada yang cocok' : 'Semua sudah lunas', v.cari ? 'Rumah yang dicari sudah lunas atau tidak wajib IPL.' : `Seluruh rumah wajib IPL sudah membayar ${namaBulan(b)}.`)}</div>`;
}
/** Nomor kuitansi memuat bulan bayarnya (IPL-202701-00001); tahun itu dimuat dulu bila belum ada. */
export async function bukaKuitansi(no, baru) {
  if (!store.db.ipl.some((i) => i.no_kuitansi === no)) await muatTahun(no.slice(4, 8));
  const db = store.db, isi = db.ipl.filter((i) => i.no_kuitansi === no && !i.dibatalkan_pada), p = isi[0]; if (!p) throw new Error('Pembayaran ini sudah dibatalkan.');
  const dulu = !!p.termasuk_saldo_awal, total = isi.reduce((a, i) => a + i.nominal, 0), hp = db.warga.find((w) => w.id === p.warga_id)?.no_hp, bulan = rangkumBulan(isi.map((i) => i.bulan));
  const baris = [['No. kuitansi', no], ['Nama', p.nama], ['Alamat', labelAlamat(p.no_rumah)], ['Bulan', bulan], ...(dulu ? [['Status', `Lunas ✓, dibayar sebelum ${tgl(p.tanggal_bayar)}. Uangnya sudah termasuk Saldo Bersih.`]] : [['Tanggal bayar', `${tgl(p.tanggal_bayar)} (${p.metode})`], ['Total', rp(total)]]), ...(p.dibuat_pada ? [['Dicatat', capWaktu(p.dibuat_pada)]] : []), ...(p.catatan ? [['Catatan', p.catatan]] : [])];
  dialog({ judul: baru ? 'Pembayaran tercatat' : 'Rincian pembayaran', isi: html`<dl class="grid gap-3">${baris.map(([k, x]) => html`<div class="sm:flex sm:justify-between gap-4"><dt class="text-slate-600">${k}</dt><dd class="font-semibold angka sm:text-right">${x}</dd></div>`)}</dl>`,
    kaki: html`${bolehKeuangan() && !baru && !dulu && !terkunci(db, bulanDari(p.tanggal_bayar)) && html`<button class="tombol tombol-garis !text-red-700 mr-auto" data-act="batal">Batalkan (Salah Input)</button>`}${bolehKeuangan() && !dulu && hp && html`<a class="tombol tombol-garis" target="_blank" rel="noopener" href="${linkWA(hp, `Assalamualaikum/Salam ${p.nama}, IPL${p.no_rumah ? ` ${alamat(p.no_rumah)}` : ''} bulan ${bulan} sebesar ${rp(total)} sudah kami terima. No. kuitansi ${no}. Terima kasih.`)}">${ikon('message-circle')}Kabari via WA</a>`}${!dulu && html`<button class="tombol tombol-hijau" data-act="pdf">${ikon('file-down')}Kuitansi PDF</button>`}`,
    aksi: { pdf: () => pdfKuitansi(store.db, no), batal: (_, d) => { d.close(); formulir({ judul: 'Batalkan (Salah Input)', bahaya: true, tombol: 'Ya, batalkan', pengantar: html`<p class="catatan mb-4">Saldo langsung dikembalikan. Catatannya tetap terlihat, dicoret dengan tulisan "Dibatalkan karena salah input".</p>`, fields: [{ nama: 'cakupan', label: 'Bulan yang dibatalkan', tipe: 'select', lebar: 1, opsi: [...(isi.length > 1 ? [['', `Seluruh kuitansi (${isi.length} bulan)`]] : []), ...isi.map((i) => [i.id, namaBulan(i.bulan)])] }], simpan: (n) => kerjakan('batal_ipl', { p_ids: n.cakupan ? [n.cakupan] : isi.map((i) => i.id), p_alasan: 'Salah input' }, 'Pembayaran IPL dibatalkan.') }); } } });
}
// ---------- Tidak wajib IPL (kotak kuning) ----------
const ALASAN = ['Tidak tinggal menetap', 'Belum menempati rumah', 'Rumah kosong', 'Sudah pindah'];
const namaRumah = (w) => alamatNama(w.no_rumah, w.nama || (w.status === 'Aktif' ? '' : w.status), ', ');
/** Isian keterangan dengan tombol pilihan cepat di atasnya. */
const isianKet = (nilai = '') => html`<div class="kolom"><label for="f-keterangan">Keterangan / Alasan <span class="text-red-700" aria-hidden="true">*</span></label><div class="saran !mt-0 mb-2" role="group" aria-label="Pilihan cepat keterangan">${ALASAN.map((x) => html`<button type="button" data-alasan="${x}" aria-pressed="${String(x === nilai)}">${x}</button>`)}</div><input id="f-keterangan" name="keterangan" class="isian" type="text" required maxlength="120" autocomplete="off" placeholder="Pilih di atas atau tulis sendiri" value="${nilai}"><p class="bantuan">Keterangan ini bisa dibaca semua warga.</p></div>`;
const tandaiAlasan = (d) => { const n = d.querySelector('[name=keterangan]').value.trim(); for (const b of d.querySelectorAll('[data-alasan]')) b.setAttribute('aria-pressed', String(b.dataset.alasan === n)); };
function pasangAlasan(d) {
  d.addEventListener('click', (e) => { const b = e.target.closest('[data-alasan]'); if (b) { d.querySelector('[name=keterangan]').value = b.dataset.alasan; tandaiAlasan(d); } });
  d.addEventListener('input', (e) => { if (e.target.name === 'keterangan') tandaiAlasan(d); });
}
const dicentang = (d, nama) => [...d.querySelectorAll(`[name=${nama}]:checked`)].map((x) => x.value);
/** Petak centang bulan dengan tombol Pilih semua. daftar: [bulan, keterangan kecil, terkunci]. */
const petakBulan = (nama, daftar, cek) => html`<div class="flex flex-wrap items-center justify-between gap-2 mb-2"><p class="font-semibold">Pilih bulan</p><button type="button" class="tombol tombol-garis tombol-kecil" data-semua="${nama}">Pilih semua</button></div><div class="pil-bulan ${nama === 'batal' && 'polos'}">${daftar.map(([b, ket, kunci]) => html`<label class="${kunci && 'kunci'}"><input type="checkbox" name="${nama}" value="${b}" ${cek === b && html`checked`} ${kunci && html`disabled`}><span>${bulanPendek(b)}${ket && html`<small>${ket}</small>`}</span></label>`)}</div>`;
function pasangSemua(d, sesudah) {
  d.addEventListener('click', (e) => { const b = e.target.closest('[data-semua]'); if (!b) return; const x = [...d.querySelectorAll(`[name=${b.dataset.semua}]:not(:disabled)`)], isi = x.some((i) => !i.checked); for (const i of x) i.checked = isi; sesudah(); });
}
/** Kotak kuning diketuk. Warga dan pengurus tanpa izin hanya membaca; pengurus berizin mendapat tombol ubah. */
function infoKuning(w, bulan) {
  const t = kuningDari(store.db, w, bulan), kelola = bolehKuning(), baris = [['Rumah', labelAlamat(w.no_rumah)], ...(w.nama ? [['Nama', w.nama]] : []), ['Bulan', namaBulan(bulan)], ['Status', html`<span class="cap cap-emas">Tidak wajib IPL</span>`], ['Keterangan', t.keterangan], ...(kelola && t.dicatat_oleh ? [['Dicatat oleh', t.diubah_oleh || t.dicatat_oleh]] : [])];
  const d = dialog({ judul: 'Tidak wajib IPL', lebar: 'dialog-kecil', isi: html`<dl class="grid gap-3">${baris.map(([k, x]) => html`<div class="flex justify-between gap-4"><dt class="text-slate-600 flex-none">${k}</dt><dd class="font-semibold text-right break-words min-w-0">${x}</dd></div>`)}</dl><p class="catatan mt-4">Bulan ini tidak ditagih dan tidak dihitung menunggak.</p>
      ${kelola && html`<div class="grid gap-2 mt-4">${bolehKeuangan() && bulan <= bulanDari(batasDepan()) && html`<button type="button" class="tombol tombol-hijau w-full" data-act="lunas">${ikon('check')}Ubah ke Lunas</button>`}<button type="button" class="tombol tombol-garis w-full" data-act="ubah">${ikon('pencil')}Ubah keterangan</button><button type="button" class="tombol tombol-garis !text-red-700 w-full" data-act="batal">Batalkan status Tidak Wajib IPL</button></div>`}`,
    kaki: html`<button type="button" class="tombol tombol-garis" data-tutup>Tutup</button>`,
    aksi: { lunas: () => { d.close(); formBayar(w, bulan); }, ubah: () => { d.close(); ubahKeterangan(w, bulan, t.keterangan); }, batal: () => { d.close(); batalKuning(w, bulan); } } });
}
function ubahKeterangan(w, bulan, lama) {
  const d = formulir({ judul: `Keterangan ${namaBulan(bulan)}`, pengantar: html`<p class="font-semibold mb-3">${namaRumah(w)}</p>`, fields: [{ tipe: 'info', isi: isianKet(lama) }],
    simpan: () => kerjakan('simpan_ipl_tidak_wajib', { p_warga_id: w.id, p_bulan: [bulan], p_keterangan: d.querySelector('[name=keterangan]').value.trim() }, 'Keterangan diperbarui.') });
  pasangAlasan(d);
}
/** Bisa beberapa bulan sekaligus, misalnya saat rumah kosong mulai ditempati. */
function batalKuning(w, bulan) {
  const db = store.db, daftar = Array.from({ length: 12 }, (_, i) => `${bulan.slice(0, 4)}-${dua(i + 1)}`).filter((b) => statusIpl(db, w, b, hariIni()) === 'kuning').map((b) => [b, kuningDari(db, w, b).keterangan]);
  const periksa = () => { d.querySelector('[data-act=simpan]').disabled = !dicentang(d, 'batal').length; };
  const d = dialog({ judul: 'Batalkan status Tidak Wajib IPL', isi: html`<p class="font-semibold mb-2">${namaRumah(w)}</p><p class="catatan mb-4">Bulan yang dipilih kembali ditagih seperti biasa, dan menjadi Menunggak bila sudah lewat jatuh tempo.</p>${petakBulan('batal', daftar, bulan)}`,
    kaki: html`<button type="button" class="tombol tombol-garis" data-tutup>Tutup</button><button type="button" class="tombol tombol-bahaya" data-act="simpan">Ya, batalkan</button>`, saatInput: periksa,
    aksi: { simpan: async (_, el) => { const b = dicentang(el, 'batal'); await kerjakan('batal_ipl_tidak_wajib', { p_warga_id: w.id, p_bulan: b }, `Status Tidak wajib IPL dibatalkan untuk ${b.length} bulan.`); el.close(); } } });
  pasangSemua(d, periksa);
}

/** Jendela satu rumah: Bayar / Lunas, dan Tidak Wajib IPL bagi yang berizin. awal = bulan yang diketuk; bila bulan itu kuning, artinya "Ubah ke Lunas". */
function formBayar(w, awal) {
  const db = store.db, h = hariIni(), pilihan = [], akhir = bulanDari(batasDepan()), dariKuning = !!awal && !!kuningDari(db, w, awal), jauh = !!awal && awal > akhir;
  const bayar = bolehKeuangan() && !jauh, kuning = bolehKuning() && !dariKuning;
  if (!bayar && !kuning) throw new Error(`IPL paling jauh dibayar untuk ${namaBulan(akhir)}.`);
  for (let b = mulaiTagih(db, w); b <= akhir; b = tambahBulan(b, 1)) if ((wajibIpl(db, w, b) || dariKuning && b === awal) && !sudahLunas(db, w, b)) pilihan.push([b, statusIpl(db, w, b, h)]);
  const t = pilihan.filter((p) => p[1] === 'menunggak').map((p) => p[0]), cek = new Set(awal ? [awal] : t.length ? t : pilihan.slice(0, 1).map((p) => p[0])), th = (awal || bulanKini()).slice(0, 4);
  const setahun = Array.from({ length: 12 }, (_, i) => `${th}-${dua(i + 1)}`).filter((b) => b >= mulaiTagih(db, w)).map((b) => { const s = statusIpl(db, w, b, h), tetap = s === 'kuning' || sudahLunas(db, w, b); return [b, s === 'kuning' ? 'Sudah ditandai' : tetap ? 'Lunas' : s === 'menunggak' ? 'Menunggak' : '', tetap]; });
  let mode = bayar ? 'bayar' : 'kuning';
  const hitung = () => {
    const k = mode === 'kuning', b = dicentang(d, k ? 'kuning' : 'bulan'), n = b.length;
    d.querySelector('[data-act=simpan]').hidden = k; d.querySelector('[data-act=tandai]').hidden = !k; d.querySelector(`[data-act=${k ? 'tandai' : 'simpan'}]`).disabled = !n;
    if (!k) d.querySelector('[data-total]').innerHTML = n ? html`<b class="text-xl text-navy angka">${rp(jumlahTarif(db, b).total)}</b> untuk ${n} bulan<br><span class="text-sm">Seluruhnya masuk ke Saldo Kas Blok C.</span>` : 'Pilih minimal satu bulan.';
    else d.querySelector('[data-pilih]').textContent = n ? `${n} bulan akan ditandai Tidak wajib IPL. Tidak ada uang yang dicatat.` : 'Pilih minimal satu bulan.';
  };
  const ganti = (m) => { mode = m; for (const x of d.querySelectorAll('[data-panel]')) x.hidden = x.dataset.panel !== m; for (const x of d.querySelectorAll('[role=tab]')) x.setAttribute('aria-selected', String(x.dataset.mode === m)); d.querySelector('.dialog-isi').scrollTop = 0; hitung(); };
  const tab = (m, label) => html`<button type="button" role="tab" id="tab-${m}" aria-controls="panel-${m}" data-act="mode" data-mode="${m}" aria-selected="${String(mode === m)}">${label}</button>`;
  const d = dialog({ judul: `${!bayar ? 'Tidak Wajib IPL' : kuning ? 'IPL' : 'Bayar IPL'} ${namaRumah(w)}`, isi: html`${bayar && kuning && html`<div class="tab-modal" role="tablist" aria-label="Status IPL">${tab('bayar', 'Bayar / Lunas')}${tab('kuning', 'Tidak Wajib IPL')}</div>`}
      <div data-panel="bayar" id="panel-bayar" ${!bayar && html`hidden`}><p class="font-semibold mb-2">Pilih bulan yang dibayar</p><div class="pil-bulan">${pilihan.map(([b, st]) => html`<label class="${st === 'menunggak' && 'nunggak'}"><input type="checkbox" name="bulan" value="${b}" ${cek.has(b) && html`checked`}><span>${bulanPendek(b)}${st === 'menunggak' && html`<small>Menunggak</small>`}</span></label>`)}</div><div class="form-grid mt-4">${kolom({ nama: 'tanggal', label: 'Tanggal bayar', tipe: 'date', min: awalCatat(db), maks: batasDepan() }, tanggalInput())}${kolom({ nama: 'metode', label: 'Cara bayar', tipe: 'select', opsi: ['Tunai', 'Transfer', 'QRIS'] })}${kolom({ nama: 'catatan', label: 'Catatan (opsional)', lebar: 1 })}</div><p class="catatan mt-4" data-total aria-live="polite"></p></div>
      ${kuning && html`<div data-panel="kuning" id="panel-kuning" ${bayar && html`hidden`}>${petakBulan('kuning', setahun, awal)}<div class="mt-4">${isianKet()}</div><p class="catatan mt-4" data-pilih aria-live="polite"></p></div>`}`,
    kaki: html`<button class="tombol tombol-garis" data-tutup>Batal</button><button class="tombol tombol-hijau" data-act="simpan">${ikon('check')}Tandai Lunas</button><button class="tombol tombol-utama" data-act="tandai" hidden>Simpan Tidak Wajib</button>`, saatInput: hitung,
    aksi: {
      mode: (b) => ganti(b.dataset.mode),
      simpan: async (_, el) => { const g = (n) => el.querySelector(`[name=${n}]`).value; const no = await kerjakan('bayar_ipl', { p_warga_id: w.id, p_bulan: dicentang(el, 'bulan'), p_tanggal: g('tanggal'), p_metode: g('metode'), p_catatan: g('catatan') }); el.close(); await bukaKuitansi(no, true); },
      tandai: async (_, el) => {
        const ket = el.querySelector('[name=keterangan]'), b = dicentang(el, 'kuning'); if (!ket.value.trim()) { ket.focus(); throw new Error('Keterangan wajib diisi. Pilih salah satu atau tulis sendiri.'); }
        await kerjakan('simpan_ipl_tidak_wajib', { p_warga_id: w.id, p_bulan: b, p_keterangan: ket.value.trim() }, `${b.length} bulan ditandai Tidak wajib IPL.`); el.close();
      },
    } });
  if (kuning) { pasangAlasan(d); pasangSemua(d, hitung); }
  hitung();
}
const rumah = (b) => store.db.warga.find((w) => w.id === b.dataset.id);
export default {
  render(sub = 'matriks') {
    if (sub !== 'tagihan') sub = 'matriks'; const s = store.db.settings;
    return html`${kepala('IPL Warga', `${rp(tarifIpl(store.db, bulanKini()).total)} per rumah setiap bulan, dibayar tanggal ${s.tgl_mulai_bayar}\u2060–\u2060${s.tgl_jatuh_tempo}. Lewat tanggal ${s.tgl_jatuh_tempo} ditandai menunggak.`, html`<button class="tombol tombol-garis" data-act="laporan">${ikon('file-down')}Rekap ${namaBulan(bulanKini())}</button>`)}${rincianIpl()}${subTab('ipl', sub, [['matriks', 'Matriks 12 Bulan'], ['tagihan', 'Tagihan Bulan Ini']])}${sub === 'matriks' ? matriks() : tagihan()}`;
  },
  ubah: { cari(x) { v.cari = x; app.gambar(); }, tahun(x) { v.tahun = x; app.gambar(); }, saring(x) { v.saring = x; app.gambar(); } },
  aksi: {
    ...aksiRincian,
    laporan: () => pdfLaporanBulanan(store.db, bulanKini(), hariIni()),
    bayar: (b) => formBayar(rumah(b)),
    sel(b) { const w = rumah(b), bulan = b.dataset.bulan, p = iplDari(store.db, w, bulan); if (p) return bukaKuitansi(p.no_kuitansi); if (kuningDari(store.db, w, bulan)) infoKuning(w, bulan); else formBayar(w, bulan); },
    async lunas(b) { const w = rumah(b), no = await kerjakan('bayar_ipl', { p_warga_id: w.id, p_bulan: [bulanKini()], p_tanggal: tanggalInput() }); toast(`IPL ${sebutWarga(w)} ${namaBulan(bulanKini())} lunas.`, 'ok', { label: 'Kuitansi PDF', klik: () => sibuk(document.body, () => pdfKuitansi(store.db, no)) }); },
  },
};
