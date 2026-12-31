import { html, ikon, rp, tgl, dua, namaBulan, bulanPendek, BULAN_PENDEK, rangkumBulan, capWaktu, tambahBulan, bulanDari, linkWA, alamat, labelAlamat, alamatNama, sebutWarga, cocokWarga } from '../lib/util.js?v=20261231-3';
import { kepala, subTab, kosong, pilih, cariKotak, dialog, formulir, toast, sibuk, kolom, adalahKontrak, capKontrak } from '../lib/ui.js?v=20261231-3';
import { rincianIpl, aksiRincian } from './rincian-ipl.js?v=20261231-3';
import { store, hariIni, bolehKeuangan, muatTahun } from '../data/store.js?v=20261231-3';
import { app, kerjakan, tanggalInput, batasDepan, bulanKini, tahunAda, daftarTahun, perluTahun } from '../lib/app.js?v=20261231-3';
import { jepitMulai, statusIpl, iplDari, sudahLunas, tunggakan, wajibIpl, rekapIpl, terkunci, tarifIpl, jumlahTarif, awalCatat } from '../lib/logic.js?v=20261231-3';
import { pdfKuitansi, pdfLaporanBulanan } from '../lib/pdf.js?v=20261231-3';

const v = { tahun: null, cari: '', saring: '' };
const TANDA = { lunas: '✓', menunggak: '!', belum: '·', netral: '–' }, NAMA = { lunas: 'Lunas', menunggak: 'Menunggak', belum: 'Belum jatuh tempo', netral: 'Tidak wajib IPL' };
const cocok = (w) => cocokWarga(w, v.cari);
const cari = () => cariKotak('cari-ipl', v.cari);

function matriks() {
  const db = store.db, h = hariIni(), th = v.tahun = tahunAda('ipl', v.tahun), bulan = Array.from({ length: 12 }, (_, i) => `${th}-${dua(i + 1)}`), kini = bulanDari(h), tunggu = perluTahun(th);
  const daftar = db.warga.filter((w) => cocok(w) && (!v.saring || (v.saring === 'menunggak') === (tunggakan(db, w, h).length > 0) && w.status === 'Aktif'));
  return html`<div class="saringan">${cari()}${pilih('tahun-ipl', 'tahun', th, daftarTahun('ipl').map((t) => [t, t]), 'Pilih tahun')}${pilih('saring-ipl', 'saring', v.saring, [['', 'Semua rumah'], ['menunggak', 'Yang menunggak'], ['lancar', 'Tanpa tunggakan']], 'Saring status')}</div>
    <div class="legenda">${Object.keys(TANDA).map((k) => html`<span><span class="sel sel-${k}">${TANDA[k]}</span>${k === 'netral' ? 'Kosong / pindah / belum wajib' : NAMA[k]}</span>`)}</div>
    ${tunggu || html`<div class="kartu kartu-rapat">${daftar.length ? html`<div class="gulir" data-gulir="matriks"><table class="matriks"><thead><tr><th class="tetap">Rumah</th>${bulan.map((b, i) => html`<th class="${b === kini && 'kini'}">${BULAN_PENDEK[i]}</th>`)}${bolehKeuangan() && html`<th></th>`}</tr></thead>
      <tbody>${daftar.map((w) => html`<tr class="${adalahKontrak(w) && 'kontrak'}"><th scope="row" class="tetap"><span class="block text-navy font-bold ${w.no_rumah ? 'whitespace-nowrap' : 'break-words'}">${sebutWarga(w)}</span><span class="block text-[13px] font-medium text-slate-600 truncate">${w.status !== 'Aktif' ? w.status : w.no_rumah ? w.nama : labelAlamat('')}</span>${capKontrak(w)}</th>${bulan.map((b) => { const s = statusIpl(db, w, b, h), aktif = s === 'lunas' || (bolehKeuangan() && s !== 'netral'), nama = `${sebutWarga(w)} ${namaBulan(b)}: ${NAMA[s]}`; return html`<td class="${b === kini && 'kini'}">${aktif ? html`<button class="sel sel-${s}" data-act="sel" data-id="${w.id}" data-bulan="${b}" aria-label="${nama}" title="${nama}">${TANDA[s]}</button>` : html`<span class="sel sel-${s}" title="${nama}" aria-label="${nama}" role="img">${TANDA[s]}</span>`}</td>`; })}${bolehKeuangan() && html`<td class="pr-3 pl-2">${w.status === 'Aktif' && html`<button class="tombol tombol-garis tombol-kecil" data-act="bayar" data-id="${w.id}">Bayar</button>`}</td>`}</tr>`)}</tbody></table></div>` : kosong('search-x', 'Tidak ada rumah yang cocok', db.warga.length ? 'Ubah kata pencarian atau saringannya.' : 'Tambahkan data rumah lebih dulu di menu Data Warga.')}</div>`}`;
}
function tagihan() {
  const db = store.db, b = bulanKini(), h = hariIni(), r = rekapIpl(db, b, h), daftar = [...r.menunggak, ...r.belum].filter(cocok);
  return html`<div class="saringan">${cari()}</div><p class="ket-tagihan">${r.menunggak.length + r.belum.length} dari ${r.wajib} rumah belum membayar IPL ${namaBulan(b)}.</p>
    <div class="kartu kartu-rapat">${daftar.length ? html`<div class="daftar">${daftar.map((w) => { const t = tunggakan(db, w, h); return html`<div class="flex-wrap ${adalahKontrak(w) && 'kontrak'}"><div class="flex-1 min-w-[160px]"><p class="font-semibold">${w.nama} ${capKontrak(w)}</p><p class="text-sm font-semibold text-navy">${labelAlamat(w.no_rumah)}</p><p class="text-sm">${t.length ? html`<span class="text-red-700 font-semibold">Menunggak ${rangkumBulan(t)}, ${rp(jumlahTarif(db, t).total)}</span>` : html`<span class="text-slate-600">Belum jatuh tempo</span>`}</p></div>${bolehKeuangan() && html`<button class="tombol tombol-garis tombol-kecil" data-act="bayar" data-id="${w.id}">Rapel</button><button class="tombol tombol-hijau tombol-kecil" data-act="lunas" data-id="${w.id}">${ikon('check')}Tandai Lunas</button>`}</div>`; })}</div>` : kosong('party-popper', v.cari ? 'Tidak ada yang cocok' : 'Semua sudah lunas', v.cari ? 'Rumah yang dicari sudah lunas atau tidak wajib IPL.' : `Seluruh rumah aktif sudah membayar IPL ${namaBulan(b)}.`)}</div>`;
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
function formBayar(w, awal) {
  const db = store.db, s = db.settings, h = hariIni(), pilihan = [];
  const akhir = bulanDari(batasDepan()); if (awal > akhir) throw new Error(`IPL paling jauh dibayar untuk ${namaBulan(akhir)}.`);
  for (let b = jepitMulai(w.mulai_ipl, db); b <= akhir; b = tambahBulan(b, 1)) if (wajibIpl(db, w, b) && !sudahLunas(db, w, b)) pilihan.push([b, statusIpl(db, w, b, h)]);
  const t = pilihan.filter((p) => p[1] === 'menunggak').map((p) => p[0]), cek = new Set(awal ? [awal] : t.length ? t : pilihan.slice(0, 1).map((p) => p[0]));
  const hitung = (d) => { const n = d.querySelectorAll('[name=bulan]:checked').length, j = jumlahTarif(db, [...d.querySelectorAll('[name=bulan]:checked')].map((x) => x.value)); d.querySelector('[data-total]').innerHTML = n ? html`<b class="text-xl text-navy angka">${rp(j.total)}</b> untuk ${n} bulan<br><span class="text-sm">Seluruhnya masuk ke Saldo Kas Blok C.</span>` : 'Pilih minimal satu bulan.'; d.querySelector('[data-act=simpan]').disabled = !n; };
  const d = dialog({ judul: `Bayar IPL ${alamatNama(w.no_rumah, w.nama, ', ')}`, isi: html`<p class="font-semibold mb-2">Pilih bulan yang dibayar</p><div class="pil-bulan">${pilihan.map(([b, st]) => html`<label class="${st === 'menunggak' && 'nunggak'}"><input type="checkbox" name="bulan" value="${b}" ${cek.has(b) && html`checked`}><span>${bulanPendek(b)}${st === 'menunggak' && html`<small>Menunggak</small>`}</span></label>`)}</div><div class="form-grid mt-4">${kolom({ nama: 'tanggal', label: 'Tanggal bayar', tipe: 'date', min: awalCatat(db), maks: batasDepan() }, tanggalInput())}${kolom({ nama: 'metode', label: 'Cara bayar', tipe: 'select', opsi: ['Tunai', 'Transfer', 'QRIS'] })}${kolom({ nama: 'catatan', label: 'Catatan (opsional)', lebar: 1 })}</div><p class="catatan mt-4" data-total aria-live="polite"></p>`,
    kaki: html`<button class="tombol tombol-garis" data-tutup>Batal</button><button class="tombol tombol-hijau" data-act="simpan">${ikon('check')}Tandai Lunas</button>`, saatInput: (_, el) => hitung(el),
    aksi: { simpan: async (_, el) => { const g = (n) => el.querySelector(`[name=${n}]`).value; const no = await kerjakan('bayar_ipl', { p_warga_id: w.id, p_bulan: [...el.querySelectorAll('[name=bulan]:checked')].map((x) => x.value), p_tanggal: g('tanggal'), p_metode: g('metode'), p_catatan: g('catatan') }); el.close(); await bukaKuitansi(no, true); } } });
  hitung(d);
}
const rumah = (b) => store.db.warga.find((w) => w.id === b.dataset.id);
export default {
  render(sub = 'matriks') {
    if (sub !== 'tagihan') sub = 'matriks'; const s = store.db.settings;
    return html`${kepala('IPL Warga', `${rp(tarifIpl(store.db, bulanKini()).total)} per rumah aktif setiap bulan, dibayar tanggal ${s.tgl_mulai_bayar}\u2060–\u2060${s.tgl_jatuh_tempo}. Lewat tanggal ${s.tgl_jatuh_tempo} ditandai menunggak.`, html`<button class="tombol tombol-garis" data-act="laporan">${ikon('file-down')}Rekap ${namaBulan(bulanKini())}</button>`)}${rincianIpl()}${subTab('ipl', sub, [['matriks', 'Matriks 12 Bulan'], ['tagihan', 'Tagihan Bulan Ini']])}${sub === 'matriks' ? matriks() : tagihan()}`;
  },
  ubah: { cari(x) { v.cari = x; app.gambar(); }, tahun(x) { v.tahun = x; app.gambar(); }, saring(x) { v.saring = x; app.gambar(); } },
  aksi: {
    ...aksiRincian,
    laporan: () => pdfLaporanBulanan(store.db, bulanKini(), hariIni()),
    bayar: (b) => formBayar(rumah(b)),
    sel(b) { const w = rumah(b), p = iplDari(store.db, w, b.dataset.bulan); if (p) return bukaKuitansi(p.no_kuitansi); formBayar(w, b.dataset.bulan); },
    async lunas(b) { const w = rumah(b), no = await kerjakan('bayar_ipl', { p_warga_id: w.id, p_bulan: [bulanKini()], p_tanggal: tanggalInput() }); toast(`IPL ${sebutWarga(w)} ${namaBulan(bulanKini())} lunas.`, 'ok', { label: 'Kuitansi PDF', klik: () => sibuk(document.body, () => pdfKuitansi(store.db, no)) }); },
  },
};
